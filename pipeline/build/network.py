"""Réseau intrant → produit au niveau HS6, construit sur données publiques.

Aucun réseau produit-produit publié n'est diffusé (O'Clery et al. 2025 :
transactions sous licence ; Fessina et al. 2025 : données ISTAT ; Karbevska et
Hidalgo 2025 : données régionales de l'OEC). On en construit un en trois couches :

1. Technologie (BEA 2017, 402 produits) : la branche I du produit p consomme le
   produit C si le coefficient technique a[C, I] dépasse un seuil (1 %).
2. Choix des HS6 à l'intérieur de C : score = poids dans le commerce mondial
   (racine) × (1 + λ × similarité des intitulés). Les intitulés HS nomment
   souvent la matière (« tubes en polymères de l'éthylène »).
3. Orientation et cycles : dans une même branche (laminé à chaud → laminé à
   froid), l'intrant doit être moins cher à la tonne que le produit. Entre
   branches, les liens sont classés par l'indice d'éloignement de la demande
   finale (Antràs et al., 2012, calculé sur la même table BEA) ; un lien
   contraire à cet ordre n'est gardé que s'il ne crée pas de cycle.

Validation sur la plasturgie saisie à la main : 62 % des liens critiques
retrouvés avec trois intrants par branche (voir docs/reseau.md).
"""
from __future__ import annotations

import math
import re
from collections import Counter

import numpy as np
import pandas as pd

STOP = set("of or and the in with not for by a an n e c heading no other than whether their thereof its "
           "excluding including nes etc made all kinds kind used which be form forms primary weight exceeding "
           "more less".split())


def _tokens(s: str) -> list[str]:
    out = []
    for x in re.findall(r"[a-z]+", str(s).lower()):
        if x in STOP or len(x) < 3:
            continue
        out.append(x[:-1] if x.endswith("s") and len(x) > 4 else x)
    return out


class TextIndex:
    """Similarité cosinus TF-IDF entre intitulés HS6 (anglais, BACI)."""

    def __init__(self, desc: dict[str, str]):
        docs = {k: Counter(_tokens(v)) for k, v in desc.items()}
        df = Counter()
        for c in docs.values():
            df.update(set(c))
        n = len(docs)
        idf = {t: math.log(n / (1 + c)) for t, c in df.items()}
        self.vec = {k: {t: c * idf[t] for t, c in v.items()} for k, v in docs.items()}
        self.norm = {k: math.sqrt(sum(x * x for x in v.values())) or 1.0 for k, v in self.vec.items()}

    def sim(self, p: str, q: str) -> float:
        a, b = self.vec.get(p, {}), self.vec.get(q, {})
        return sum(w * b.get(t, 0.0) for t, w in a.items()) / (self.norm.get(p, 1.0) * self.norm.get(q, 1.0))


def upstreamness(use: pd.DataFrame, output: pd.Series) -> pd.Series:
    """Éloignement de la demande finale (Antràs, Chor, Fally et Hillberry 2012).

    U = (I − Δ)⁻¹ · 1, avec Δ[i, j] = a[i, j] × Y[j] / Y[i] : part de la production
    de i consommée par j. U = 1 pour un produit entièrement final.
    """
    codes = [c for c in use.index if c in use.columns]
    a = use.loc[codes, codes].to_numpy()
    y = output.reindex(codes).fillna(0).to_numpy()
    with np.errstate(divide="ignore", invalid="ignore"):
        delta = np.where(y[:, None] > 0, a * y[None, :] / y[:, None], 0.0)
    delta = np.nan_to_num(delta)
    rs = delta.sum(1)
    over = rs >= 0.999                     # garantit l'inversibilité (lignes dominées par l'usage intermédiaire)
    delta[over] = delta[over] / rs[over, None] * 0.999
    u = np.linalg.solve(np.eye(len(codes)) - delta, np.ones(len(codes)))
    return pd.Series(u, index=codes)


def build_edges(outputs: list[str], hs_bea: pd.DataFrame, a: pd.DataFrame, world: pd.Series,
                text: TextIndex, upstream: pd.Series, uv: dict[str, float], seuil: float = 0.01,
                seuil_critique: float = 0.05, k: int = 3, poids_texte: float = 10.0,
                intermediaires: set[str] | None = None) -> pd.DataFrame:
    """Liens candidats intrant → produit pour chaque HS6 de `outputs`.

    `intermediaires` : si fourni, seuls ces HS6 (biens intermédiaires au sens de
    la BEC) peuvent être des intrants."""
    hb = hs_bea.dropna(subset=["bea"]).set_index("hs6")["bea"]
    goods = {c for c in a.index if c[:1] in "123"}
    by_comm = hb.groupby(hb).apply(lambda s: list(s.index)).to_dict()
    rows = []
    for p in outputs:
        ind = hb.get(p)
        if ind is None or ind not in a.columns:
            continue
        col = a[ind]
        for comm, coef in col[col >= seuil].items():
            if comm not in goods:
                continue
            cands = [q for q in by_comm.get(comm, []) if q != p and q in world.index
                     and (intermediaires is None or q in intermediaires)]
            same = comm == ind
            if same:   # même branche : intrant moins cher à la tonne et intitulé proche
                cands = [q for q in cands if q in uv and p in uv and uv[q] < 0.95 * uv[p] and text.sim(p, q) >= 0.1]
            if not cands:
                continue
            w = world.reindex(cands).fillna(0)
            sh = np.sqrt(w / w.max()) if w.max() > 0 else w
            ts = pd.Series({q: text.sim(p, q) for q in cands})
            score = sh * (1 + poids_texte * ts)
            chosen = score[score > 0].sort_values(ascending=False).head(2 if same else k)
            if chosen.empty:
                continue
            split = chosen / chosen.sum()
            for q in chosen.index:
                rows.append({"from": q, "to": p, "bea_intrant": comm, "bea_produit": ind,
                             "coef_bea": round(float(coef), 4), "part_valeur": round(float(coef * split[q]), 4),
                             "similarite": round(float(ts[q]), 3), "meme_branche": same,
                             "u_intrant": round(float(upstream.get(comm, np.nan)), 3),
                             "u_produit": round(float(upstream.get(ind, np.nan)), 3),
                             "kind": "critique" if coef >= seuil_critique else "secondaire"})
    cols = ["from", "to", "bea_intrant", "bea_produit", "coef_bea", "part_valeur", "similarite",
            "meme_branche", "u_intrant", "u_produit", "kind"]
    return pd.DataFrame(rows, columns=cols)


def break_cycles(edges: pd.DataFrame) -> pd.DataFrame:
    """Retire le minimum de liens pour obtenir un graphe sans cycle.

    Ordre de priorité : liens de même branche (déjà orientés par le prix), puis
    liens conformes à l'ordre amont → aval, puis les autres par coefficient
    décroissant. Un lien n'est ajouté que s'il ne ferme pas de cycle.
    """
    import networkx as nx
    if edges.empty:
        return edges
    e = edges.copy()
    e["ordre"] = np.where(e["meme_branche"], 0, np.where(e["u_intrant"] > e["u_produit"], 1, 2))
    e = e.sort_values(["ordre", "coef_bea"], ascending=[True, False])
    g = nx.DiGraph()
    keep = []
    for i, r in e.iterrows():
        if g.has_node(r["to"]) and g.has_node(r["from"]) and nx.has_path(g, r["to"], r["from"]):
            continue
        g.add_edge(r["from"], r["to"])
        keep.append(i)
    return edges.loc[sorted(keep)]


def prune(edges: pd.DataFrame, max_critiques: int = 3, max_secondaires: int = 2, max_meme_branche: int = 1) -> pd.DataFrame:
    """Garde, pour chaque produit, ses intrants les plus lourds dans la valeur :
    au plus `max_critiques` liens critiques, `max_secondaires` secondaires, et
    `max_meme_branche` lien interne à sa propre branche."""
    if edges.empty:
        return edges
    e = edges.sort_values("part_valeur", ascending=False)
    same = e[e["meme_branche"]].groupby("to").head(max_meme_branche)
    other = e[~e["meme_branche"]]
    crit = other[other["kind"] == "critique"].groupby("to").head(max_critiques)
    sec = other[other["kind"] == "secondaire"].groupby("to").head(max_secondaires)
    return pd.concat([same, crit, sec]).sort_index()


def filiere_graph(core: list[str], edges: pd.DataFrame, imports: pd.Series, max_amont: int = 40,
                  elagage: dict | None = None) -> tuple[list[str], pd.DataFrame]:
    """Nœuds et liens d'une filière : le cœur, ses intrants directs, puis les
    intrants critiques de ces intrants ; les intrants sont classés par
    importations algériennes et plafonnés à `max_amont`."""
    core = list(dict.fromkeys(core))
    edges = prune(edges, **(elagage or {}))
    e1 = edges[edges["to"].isin(core)]
    lvl1 = [q for q in e1["from"].unique() if q not in core]
    e2 = edges[edges["to"].isin(lvl1) & (edges["kind"] == "critique")]
    lvl2 = [q for q in e2["from"].unique() if q not in core and q not in lvl1]
    rank = lambda xs: sorted(xs, key=lambda q: -float(imports.get(q, 0.0)))
    amont = (rank(lvl1) + rank(lvl2))[:max_amont]
    nodes = core + amont
    keep = set(nodes)
    e = edges[edges["from"].isin(keep) & edges["to"].isin(keep)].drop_duplicates(["from", "to"])
    return nodes, break_cycles(e).reset_index(drop=True)


def stages(nodes: list[str], edges: pd.DataFrame) -> dict[str, int]:
    """Étape = longueur du plus long chemin depuis une source (1 = amont)."""
    parents = edges.groupby("to")["from"].apply(list).to_dict()
    memo: dict[str, int] = {}
    def depth(n: str, seen: tuple = ()) -> int:
        if n in memo:
            return memo[n]
        if n in seen:
            raise ValueError(f"cycle autour de {n}")
        d = 1 + max((depth(p, seen + (n,)) for p in parents.get(n, [])), default=0)
        memo[n] = d
        return d
    return {n: depth(n) for n in nodes}


def validate(auto: pd.DataFrame, manual: pd.DataFrame, nodes: set[str]) -> dict:
    """Compare les liens automatiques aux liens saisis à la main, dans un ensemble de nœuds."""
    au = auto[auto["from"].isin(nodes) & auto["to"].isin(nodes)]
    a_set = set(zip(au["from"], au["to"]))
    crit = manual[manual["kind"] == "critique"]
    m_all = set(zip(manual["from"], manual["to"]))
    tested = set(auto["to"])
    m_crit = {e for e in zip(crit["from"], crit["to"]) if e[1] in tested}
    return {"liens_auto": len(a_set), "liens_critiques_manuels_testables": len(m_crit),
            "precision_vs_manuel": round(len(a_set & m_all) / len(a_set), 3) if a_set else None,
            "rappel_critiques": round(len(a_set & m_crit) / len(m_crit), 3) if m_crit else None,
            "trouves": sorted(a_set & m_crit), "manques": sorted(m_crit - a_set), "en_plus": sorted(a_set - m_all)}
