"""Eurostat : statistiques structurelles d'entreprises (SBS) par branche NACE à 4 chiffres.

Jeu de données sbs_ovw_act, UE à 27, dernière année disponible. Sert à trois
critères sans source algérienne publique : emplois par million de production,
intensité en capital, et structure de coût du DRC indicatif.
"""
from __future__ import annotations

import json
import urllib.request
from pathlib import Path

RAW = Path(__file__).resolve().parents[2] / "data" / "raw" / "eurostat"
API = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/"
INDICS = ["EMP_NR", "VAL_OUT_MEUR", "AV_MEUR", "AV_VAL_OUT_PC", "GRSINV_TNCA_MEUR",
          "EXPN_SAL_BEN_MEUR", "PUR_NRG_MEUR", "ENT_NR"]


def _get(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": "trade-data-pipeline/0.1"})
    with urllib.request.urlopen(req, timeout=90) as r:
        return json.load(r)


def _cached(name: str, url: str) -> dict:
    import hashlib
    RAW.mkdir(parents=True, exist_ok=True)
    p = RAW / f"{name}_{hashlib.sha1(url.encode()).hexdigest()[:10]}.json"
    if not p.exists():
        p.write_text(json.dumps(_get(url)))
    return json.loads(p.read_text())


def sbs(naces: list[str], years: tuple[int, ...] = (2022, 2021, 2020)) -> dict[str, dict]:
    """Indicateurs par branche : {nace: {indic: valeur, 'annee': a}}.

    Pour chaque branche et chaque indicateur, prend l'année la plus récente
    disponible (certaines cellules sont confidentielles).
    """
    q = "&".join([f"nace_r2={n}" for n in naces] + [f"indic_sbs={i}" for i in INDICS] +
                 [f"time={y}" for y in years])
    d = _cached("sbs_ovw_act", f"{API}sbs_ovw_act?format=JSON&lang=FR&geo=EU27_2020&{q}")
    global LABELS
    LABELS = dict(d["dimension"]["nace_r2"]["category"].get("label", {}))
    dims = d["id"]
    size = d["size"]
    cats = {k: {v: i for v, i in d["dimension"][k]["category"]["index"].items()} for k in dims}
    inv = {k: {i: v for v, i in cats[k].items()} for k in dims}
    out: dict[str, dict] = {}
    for flat, val in d["value"].items():
        flat = int(flat)
        coord = {}
        for k, s in zip(reversed(dims), reversed(size)):
            coord[k] = inv[k][flat % s]
            flat //= s
        n, ind, t = coord["nace_r2"], coord["indic_sbs"], int(coord["time"])
        cell = out.setdefault(n, {})
        if ind not in cell or t > cell[ind][1]:
            cell[ind] = (val, t)
    return {n: {**{i: v for i, (v, _) in c.items()}, "annees": sorted({t for _, t in c.values()})}
            for n, c in out.items()}


LABELS: dict[str, str] = {}   # libellés français des branches, remplis par sbs()

CHILDREN = {"C201": ["C2011", "C2012", "C2013", "C2014", "C2015", "C2016", "C2017"],
            "C222": ["C2221", "C2222", "C2223", "C2229"]}


def fill_by_difference(sbs: dict, keys: tuple[str, ...] = ("EMP_NR", "ENT_NR", "GRSINV_TNCA_MEUR")) -> dict:
    """Complète une cellule confidentielle par différence : parent − somme des sœurs publiées.

    N'agit que si toutes les sœurs sont connues. La valeur reçoit la mention
    « par différence » dans `sbs[code]['par_difference']`.
    """
    for parent, kids in CHILDREN.items():
        for key in keys:
            total = sbs.get(parent, {}).get(key)
            missing = [c for c in kids if sbs.get(c, {}).get(key) is None]
            if total is None or len(missing) != 1:
                continue
            known = sum(sbs[c][key] for c in kids if c not in missing)
            if total > known:
                cell = sbs.setdefault(missing[0], {})
                cell[key] = total - known
                cell.setdefault("par_difference", []).append(key)
    return sbs


def eur_usd(years: tuple[int, ...]) -> float:
    """Taux moyen dollars par euro (BCE via Eurostat, ert_bil_eur_a)."""
    q = "&".join(f"time={y}" for y in years)
    d = _cached("ert_bil_eur_a", f"{API}ert_bil_eur_a?format=JSON&currency=USD&statinfo=AVG&{q}")
    vals = list(d["value"].values())
    return sum(vals) / len(vals)


def describe() -> dict:
    return {"nom": "Eurostat, SBS (sbs_ovw_act), UE à 27, NACE Rév. 2 à 4 chiffres",
            "url": "https://ec.europa.eu/eurostat/databrowser/view/sbs_ovw_act/default/table",
            "present": any(RAW.glob("sbs_ovw_act_*.json"))}
