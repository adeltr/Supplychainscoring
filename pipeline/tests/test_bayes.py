"""Tests du modèle de probabilité de réussite."""
import numpy as np
import pandas as pd
import pytest

from pipeline.build import bayes


def test_logistique_retrouve_les_coefficients():
    rng = np.random.default_rng(0)
    x = rng.normal(size=20000)
    y = (rng.random(20000) < 1 / (1 + np.exp(-(-1 + 2 * x)))).astype(float)
    beta = bayes.logit_fit(np.column_stack([np.ones_like(x), x]), y)
    assert beta[0] == pytest.approx(-1, abs=0.1) and beta[1] == pytest.approx(2, abs=0.1)


def test_auc():
    assert bayes.auc(np.array([0.1, 0.2, 0.8, 0.9]), np.array([0, 0, 1, 1])) == 1.0
    assert bayes.auc(np.array([0.9, 0.8, 0.2, 0.1]), np.array([0, 0, 1, 1])) == 0.0


def test_densite_bornee():
    m = pd.DataFrame([[1, 1, 0], [1, 0, 1], [0, 1, 1]], index=["c1", "c2", "c3"], columns=list("abc"), dtype=np.float32)
    d = bayes.density(m)
    assert ((d.to_numpy() >= 0) & (d.to_numpy() <= 1)).all()


def test_intrants_produits_augmentent_la_probabilite():
    coef = {"constante": -3.0, "proximite": 5.0, "part_intrants": 1.5, "a_des_intrants": -0.5}
    p0 = bayes.probability(coef, 0.2, 0.0, True)
    p1 = bayes.probability(coef, 0.2, 1.0, True)
    assert p1 > p0
    assert bayes.probability(coef, None, 1.0, True) is None
