"""Probabilité de réussite d'une production nouvelle, calibrée sur l'expérience des pays.

Question : un pays qui n'exporte pas un produit p avec avantage comparatif en
2012 l'exporte-t-il en 2022-2024 ? On l'estime sur tous les pays de BACI :

    logit P = a + b × proximité + c × part des intrants critiques produits + d × [a des intrants]

- proximité (densité) : à quel point p ressemble au panier d'exportation du pays
  en 2012 (même calcul que le critère « proximité des savoir-faire ») ;
- part des intrants critiques produits : parmi les intrants critiques de p
  (réseau automatique), la part que le pays exportait avec RCA ≥ 1 en 2012.

Lecture bayésienne : la proximité donne la cote a priori ; chaque intrant
critique déjà produit la multiplie par exp(c × 1/n) (rapport de vraisemblance).
L'estimation est une régression logistique (moindres carrés repondérés).
"""
from __future__ import annotations

import numpy as np
import pandas as pd


def binary_rca(exports: pd.DataFrame, min_country: float = 1e9, min_product: float = 1e7) -> pd.DataFrame:
    """Matrice pays × produit : 1 si RCA ≥ 1 (moyenne des années fournies)."""
    x = (exports.groupby(["country", "k"])["exports"].sum() / exports["t"].nunique()).unstack(fill_value=0.0)
    x = x.loc[x.sum(1) >= min_country, x.sum(0) >= min_product]
    a = x.to_numpy()
    rca = (a / a.sum(1, keepdims=True)) / (a.sum(0, keepdims=True) / a.sum())
    return pd.DataFrame((rca >= 1).astype(np.float32), index=x.index, columns=x.columns)


def density(m: pd.DataFrame) -> pd.DataFrame:
    """Densité pays × produit (Hidalgo et al. 2007), à partir de la matrice binaire."""
    M = m.to_numpy()
    ub = M.sum(0)
    co = M.T @ M
    cond = co / np.where(ub == 0, 1, ub)[None, :]
    phi = np.minimum(cond, cond.T)
    np.fill_diagonal(phi, 0.0)
    den = phi.sum(1)
    d = (M @ phi.T) / np.where(den == 0, 1, den)[None, :]
    return pd.DataFrame(d, index=m.index, columns=m.columns)


def logit_fit(X: np.ndarray, y: np.ndarray, iters: int = 50, ridge: float = 1e-6) -> np.ndarray:
    """Régression logistique par moindres carrés repondérés (Newton-Raphson)."""
    beta = np.zeros(X.shape[1])
    for _ in range(iters):
        z = X @ beta
        p = 1 / (1 + np.exp(-z))
        w = np.clip(p * (1 - p), 1e-9, None)
        g = X.T @ (y - p) - ridge * beta
        h = (X * w[:, None]).T @ X + ridge * np.eye(X.shape[1])
        step = np.linalg.solve(h, g)
        beta += step
        if np.abs(step).max() < 1e-8:
            break
    return beta


def auc(score: np.ndarray, y: np.ndarray) -> float:
    """Aire sous la courbe ROC (statistique de Mann-Whitney)."""
    order = np.argsort(score)
    ranks = np.empty(len(score)); ranks[order] = np.arange(1, len(score) + 1)
    pos = y == 1
    n1, n0 = pos.sum(), (~pos).sum()
    return float((ranks[pos].sum() - n1 * (n1 + 1) / 2) / (n1 * n0)) if n1 and n0 else float("nan")


def features(m_before: pd.DataFrame, dens: pd.DataFrame, crit: dict[str, list[str]], products: list[str]):
    """Variables explicatives pour chaque couple (pays, produit) : proximité, part, indicatrice."""
    prods = [p for p in products if p in m_before.columns]
    share = np.zeros((len(m_before.index), len(prods)), dtype=np.float32)
    has = np.zeros(len(prods), dtype=np.float32)
    for j, p in enumerate(prods):
        ins = [q for q in crit.get(p, []) if q in m_before.columns]
        if ins:
            has[j] = 1.0
            share[:, j] = m_before[ins].to_numpy().mean(1)
    return prods, dens[prods].to_numpy(), share, has


def calibrate(m_before: pd.DataFrame, m_after: pd.DataFrame, crit: dict[str, list[str]],
              products: list[str], seed: int = 1) -> dict:
    """Estime le modèle sur les couples (pays, produit) non exportés au départ."""
    common_c = m_before.index.intersection(m_after.index)
    common_p = [p for p in products if p in m_before.columns and p in m_after.columns]
    mb, ma = m_before.loc[common_c], m_after.loc[common_c, common_p]
    dens = density(mb)
    prods, D, S, H = features(mb, dens, crit, common_p)
    y0 = mb[prods].to_numpy()
    y1 = ma[prods].to_numpy()
    mask = y0 == 0                                   # pas d'avantage comparatif au départ
    Xd, Xs = D[mask], S[mask]
    Xh = np.broadcast_to(H[None, :], D.shape)[mask]
    y = y1[mask]
    X = np.column_stack([np.ones_like(Xd), Xd, Xs, Xh])
    # validation : pays tirés au hasard, 20 % mis de côté
    rng = np.random.default_rng(seed)
    test_c = rng.random(len(common_c)) < 0.2
    rows = np.broadcast_to(test_c[:, None], D.shape)[mask]
    beta_tr = logit_fit(X[~rows], y[~rows])
    beta = logit_fit(X, y)
    pred = 1 / (1 + np.exp(-(X @ beta)))
    pred_te = 1 / (1 + np.exp(-(X[rows] @ beta_tr)))
    # même modèle sans les intrants, pour mesurer leur apport
    beta0 = logit_fit(X[~rows][:, :2], y[~rows])
    pred0_te = 1 / (1 + np.exp(-(X[rows][:, :2] @ beta0)))
    return {
        "coefficients": {"constante": float(beta[0]), "proximite": float(beta[1]),
                         "part_intrants": float(beta[2]), "a_des_intrants": float(beta[3])},
        "observations": int(len(y)), "taux_de_base": float(y.mean()),
        "auc_validation": round(auc(pred_te, y[rows]), 3),
        "auc_validation_sans_intrants": round(auc(pred0_te, y[rows]), 3),
        "auc_estimation": round(auc(pred, y), 3),
        "rapport_cotes_tous_intrants": round(float(np.exp(beta[2])), 2),
        "pays": int(len(common_c)), "produits": int(len(prods)),
    }


def probability(coef: dict, prox: float | None, share: float, has_inputs: bool) -> float | None:
    if prox is None:
        return None
    z = coef["constante"] + coef["proximite"] * prox + coef["part_intrants"] * share + coef["a_des_intrants"] * float(has_inputs)
    return 1 / (1 + np.exp(-z))
