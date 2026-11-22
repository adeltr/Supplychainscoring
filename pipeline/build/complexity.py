"""Complexité économique au niveau HS6, calculée sur BACI.

Le Growth Lab ne publie la distance, la complexité (PCI) et le gain
d'opportunité (COG) qu'au niveau HS4. On les recalcule ici au niveau HS6 avec
la méthode standard (Hidalgo et Hausmann 2009 ; Hausmann et al. 2014) :

- M[c,p] = 1 si le RCA du pays c pour le produit p est ≥ 1 ;
- proximité φ[p,q] = min(P(M_p | M_q), P(M_q | M_p)) ;
- densité d[c,p] = Σ_q φ[p,q] M[c,q] / Σ_q φ[p,q]   (proximité des savoir-faire = densité) ;
- PCI : deuxième vecteur propre de la matrice produit-produit, centré-réduit ;
- COG[c,p] = Σ_q φ[p,q] / Σ_r φ[r,q] × (1 − M[c,q]) × PCI_q.

Filtres usuels : pays exportant au moins 1 Md USD par an, produits dont les
exportations mondiales dépassent 10 M USD.
"""
from __future__ import annotations

import numpy as np
import pandas as pd


def compute(exports: pd.DataFrame, focus: int, min_country: float = 1e9, min_product: float = 1e7) -> pd.DataFrame:
    """`exports` : t, country, k, exports (USD). Rend k, density, pci, cog, rca pour `focus`."""
    x = exports.groupby(["country", "k"])["exports"].sum() / exports["t"].nunique()
    x = x.unstack(fill_value=0.0)
    x = x.loc[x.sum(axis=1) >= min_country, x.sum(axis=0) >= min_product]
    if focus not in x.index:
        raise ValueError("pays absent après filtrage")
    X = x.to_numpy(dtype=np.float64)
    rca = (X / X.sum(1, keepdims=True)) / (X.sum(0, keepdims=True) / X.sum())
    M = (rca >= 1).astype(np.float32)
    keep = M.sum(0) > 0
    M, rca, cols = M[:, keep], rca[:, keep], x.columns[keep]
    ubiq = M.sum(0)
    co = M.T @ M                                   # pays exportant p et q
    cond = co / ubiq[None, :]                      # P(p | q)
    phi = np.minimum(cond, cond.T)
    np.fill_diagonal(phi, 0.0)
    # PCI : matrice M̃_pp' = Σ_c M_cp M_cp' / (k_c k_p)
    div = M.sum(1)
    Mt = (M / div[:, None]).T @ M / ubiq[:, None]
    vals, vecs = np.linalg.eig(Mt)
    order = np.argsort(-vals.real)
    v = vecs[:, order[1]].real
    if np.corrcoef(v, -ubiq)[0, 1] < 0:            # signe : peu ubiquitaire = complexe
        v = -v
    pci = (v - v.mean()) / v.std()
    i = list(x.index).index(focus)
    m = M[i]
    density = (phi @ m) / phi.sum(1)
    colsum = phi.sum(0)
    w = phi / np.where(colsum == 0, 1, colsum)[None, :]
    cog = w @ ((1 - m) * pci)
    return pd.DataFrame({"k": cols, "density": density, "pci": pci, "cog": cog, "rca": rca[i]})
