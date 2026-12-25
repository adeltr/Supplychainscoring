"""Indicateurs fins par produit : prix unitaires, valeur ajoutée aux prix
mondiaux, taux de protection effective, structure de coût (Eurostat), DRC
indicatif, séries annuelles. Fonctions pures, testées sur des cas à la main.
"""
from __future__ import annotations

import math

import pandas as pd


def unit_values(series: pd.DataFrame, years: list[int]) -> dict[str, float]:
    """Prix unitaire mondial (USD par tonne) moyen sur `years`."""
    s = series[series["t"].isin(years)].groupby("k")[["world_v", "world_q"]].sum()
    s = s[s["world_q"] > 0]
    return (s["world_v"] / s["world_q"]).to_dict()


def _num(v) -> float | None:
    try:
        return None if v is None or pd.isna(v) else float(v)
    except (TypeError, ValueError):
        return None


_INDEX: dict[int, tuple[pd.DataFrame, dict]] = {}


def critical_inputs(edges: pd.DataFrame, k: str) -> list[tuple[str, float | None, float | None]]:
    """(intrant, coefficient en tonnes, part dans la valeur) des liens critiques vers k.

    L'index des liens critiques est construit une fois par table (appels répétés)."""
    cached = _INDEX.get(id(edges))
    if cached is None or cached[0] is not edges:
        idx: dict[str, list] = {}
        crit = edges[edges["kind"] == "critique"]
        for r in crit.to_dict("records"):
            idx.setdefault(r["to"], []).append((r["from"], _num(r.get("coef_t_par_t")), _num(r.get("part_valeur"))))
        _INDEX[id(edges)] = cached = (edges, idx)
    return list(cached[1].get(k, []))


def va_share(k: str, edges: pd.DataFrame, uv: dict[str, float], fallback: float | None) -> tuple[float | None, str, list]:
    """Part de la valeur ajoutée dans la valeur du produit, aux prix mondiaux.

    VA = 1 − Σ coef_i × pu_i / pu_k, sur les intrants critiques de la filière.
    Un lien du réseau automatique donne directement sa part dans la valeur
    (coefficient BEA). Sans intrant (matière première) ou si un coefficient ou
    un prix manque, on prend la part de la branche dans l'UE (`fallback`).
    Rend (part, méthode, détail des intrants).
    """
    ins = critical_inputs(edges, k)
    if not ins:
        return fallback, "branche UE (Eurostat)", []
    if all(pv is not None and c is None for _, c, pv in ins):
        # réseau automatique : parts de valeur BEA (prix américains)
        detail = [{"hs6": i, "coef_t_par_t": None, "prix_usd_t": None if i not in uv else round(uv[i]),
                   "part_valeur": round(pv, 3)} for i, _, pv in ins]
        # la VA reste celle de la branche (UE) ; les parts BEA servent à la protection effective
        return fallback, "branche UE (Eurostat) ; parts des intrants : BEA 2017", detail
    if k not in uv:
        return fallback, "branche UE (Eurostat)", []
    detail, cost = [], 0.0
    for i, c, _ in ins:
        if c is None or i not in uv:
            return fallback, "branche UE (Eurostat) : coefficient ou prix manquant", []
        share = c * uv[i] / uv[k]
        cost += share
        detail.append({"hs6": i, "coef_t_par_t": c, "prix_usd_t": round(uv[i]), "part_valeur": round(share, 3)})
    return 1 - cost, "prix unitaires mondiaux et coefficients techniques", detail


def effective_protection(t_out: float | None, inputs: list[dict], tariffs: dict[str, float | None]) -> float | None:
    """Taux de protection effective (Corden) : (t_j − Σ a_ij t_i) / (1 − Σ a_ij), en %."""
    if t_out is None or not inputs:
        return None
    a = [x["part_valeur"] for x in inputs]
    ts = [tariffs.get(x["hs6"]) for x in inputs]
    if any(t is None for t in ts) or sum(a) >= 1:
        return None
    return (t_out - sum(ai * ti for ai, ti in zip(a, ts))) / (1 - sum(a))


def branch(sbs: dict, nace: str, parent: str, key: str) -> tuple[float | None, str | None]:
    """Valeur d'un indicateur pour la branche, ou pour la branche parente si confidentielle."""
    for code in (nace, parent):
        v = sbs.get(code, {}).get(key)
        if v is not None:
            return float(v), code
    return None, None


def cost_structure(sbs: dict, nace: str, parent: str, eurusd: float, p: dict) -> dict:
    """Emplois par M USD, intensité en capital, part de VA, et composantes du DRC."""
    emp, c1 = branch(sbs, nace, parent, "EMP_NR")
    out, c2 = branch(sbs, nace, parent, "VAL_OUT_MEUR")
    inv, c3 = branch(sbs, nace, parent, "GRSINV_TNCA_MEUR")
    va, c4 = branch(sbs, nace, parent, "AV_VAL_OUT_PC")
    # chaque ratio doit venir d'une même branche pour son numérateur et son dénominateur
    def ratio(num, cn, key_den):
        if num is None:
            return None, None
        den = sbs.get(cn, {}).get(key_den)
        return (None, None) if not den else (num / den, cn)
    ent, c5 = branch(sbs, nace, parent, "ENT_NR")
    e_per_meur, ce = ratio(emp, c1, "VAL_OUT_MEUR")
    inv_per_ent, cent = ratio(inv, c3, "ENT_NR")
    i_per_out, ci = ratio(inv, c3, "VAL_OUT_MEUR")
    emplois = None if e_per_meur is None else e_per_meur / eurusd           # par M USD
    k_y = None if i_per_out is None else i_per_out / p["taux_depreciation"]
    labour_cost = p["salaire_net_mensuel_dzd"] * 12 * p["coef_cout_employeur"]
    travail = None if emplois is None else emplois / 1e6 * p["facteur_productivite"] * labour_cost  # DZD par USD produit
    capital = None if k_y is None else k_y * (p["cout_du_capital"] + p["taux_depreciation"])        # USD par USD produit
    # capital de l'entreprise type de la branche (M USD) : ordre de grandeur du ticket d'investissement
    capital_ent = None if inv_per_ent is None else inv_per_ent / p["taux_depreciation"] * eurusd
    return {"emplois_par_musd": emplois, "intensite_capital": k_y, "capital_par_entreprise_musd": capital_ent, "va_part_branche": None if va is None else va / 100,
            "travail_dzd_par_usd": travail, "capital_usd_par_usd": capital,
            "branches": {"emplois": ce, "capital": ci, "va": c4, "capital_entreprise": cent}}


def drc(travail_dzd: float | None, capital_usd: float | None, va: float | None, rate: float | None) -> float | None:
    """DRC = (travail en DZD / taux + charge du capital en USD) / VA aux prix mondiaux, par USD produit."""
    if None in (travail_dzd, capital_usd, va) or not rate:
        return None
    if va <= 0:
        return math.inf
    return (travail_dzd / rate + capital_usd) / va


def growth(series: dict[int, float], first: int, last: int) -> float | None:
    """Taux de croissance annuel moyen entre deux années (None si une valeur est nulle)."""
    a, b = series.get(first), series.get(last)
    if not a or not b or a <= 0 or b <= 0:
        return None
    return (b / a) ** (1 / (last - first)) - 1
