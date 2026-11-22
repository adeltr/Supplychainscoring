"""Tests du réseau automatique, sur des cas construits à la main."""
import numpy as np
import pandas as pd
import pytest

from pipeline.build import network
from pipeline.sources import bea


def test_similarite_des_intitules():
    t = network.TextIndex({"A": "Ethylene polymers: polyethylene", "B": "Tubes of polymers of ethylene",
                           "C": "Polymers of vinyl chloride", "D": "Wheat and meslin"})
    assert t.sim("B", "A") > t.sim("B", "C") >= t.sim("B", "D") == 0   # « polymer » est partout : poids nul


def test_eloignement_de_la_demande_finale():
    # deux produits : M n'est vendu qu'à F ; F n'est vendu qu'en demande finale
    use = pd.DataFrame([[0.0, 0.5], [0.0, 0.0]], index=["M", "F"], columns=["M", "F"])
    out = pd.Series({"M": 50.0, "F": 100.0})
    u = network.upstreamness(use, out)
    assert u["F"] == pytest.approx(1.0) and u["M"] == pytest.approx(2.0, rel=1e-3)   # plafond de 0,999 sur Δ


def edges_df(rows):
    cols = ["from", "to", "coef_bea", "meme_branche", "u_intrant", "u_produit", "kind", "part_valeur"]
    return pd.DataFrame([dict(zip(cols, r)) for r in rows])


def test_suppression_minimale_des_cycles():
    # A → B → C → A : le lien contraire à l'ordre amont-aval (C → A) saute
    e = edges_df([("A", "B", 0.2, False, 3, 2, "critique", 0.1), ("B", "C", 0.2, False, 2, 1, "critique", 0.1),
                  ("C", "A", 0.3, False, 1, 3, "critique", 0.1)])
    kept = network.break_cycles(e)
    assert set(zip(kept["from"], kept["to"])) == {("A", "B"), ("B", "C")}


def test_etapes_par_plus_long_chemin():
    e = edges_df([("A", "B", 0, False, 0, 0, "critique", 0), ("B", "C", 0, False, 0, 0, "critique", 0),
                  ("A", "C", 0, False, 0, 0, "critique", 0)])
    assert network.stages(["A", "B", "C"], e) == {"A": 1, "B": 2, "C": 3}


def test_graphe_de_filiere_et_plafond_amont():
    e = edges_df([("X", "P", 0.1, False, 3, 1, "critique", 0.1), ("Y", "P", 0.02, False, 3, 1, "secondaire", 0.02),
                  ("Z", "X", 0.1, False, 4, 3, "critique", 0.1), ("W", "Y", 0.1, False, 4, 3, "critique", 0.1)])
    nodes, ee = network.filiere_graph(["P"], e, pd.Series({"X": 10.0, "Y": 5.0, "Z": 1.0, "W": 0.5}), max_amont=3)
    assert nodes == ["P", "X", "Y", "Z"]                     # W dépasse le plafond
    assert ("W", "Y") not in set(zip(ee["from"], ee["to"]))


def test_validation():
    auto = pd.DataFrame({"from": ["A", "B"], "to": ["C", "C"]})
    manual = pd.DataFrame({"from": ["A", "D"], "to": ["C", "C"], "kind": ["critique", "critique"]})
    v = network.validate(auto, manual, {"A", "B", "C", "D"})
    assert v["rappel_critiques"] == 0.5 and v["precision_vs_manuel"] == 0.5


def test_expansion_des_codes_naics():
    assert bea._expand("11111-2") == ["11111", "11112"]
    assert bea._expand("3251") == ["3251"]
    assert bea._expand("abc") == []


def test_elagage_garde_les_intrants_les_plus_lourds():
    e = edges_df([("A", "P", 0.2, False, 3, 1, "critique", 0.20), ("B", "P", 0.2, False, 3, 1, "critique", 0.10),
                  ("C", "P", 0.2, False, 3, 1, "critique", 0.05), ("D", "P", 0.02, False, 3, 1, "secondaire", 0.02),
                  ("E", "P", 0.02, False, 3, 1, "secondaire", 0.01)])
    kept = network.prune(e, max_critiques=2, max_secondaires=1)
    assert set(kept["from"]) == {"A", "B", "D"}
