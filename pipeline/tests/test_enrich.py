"""Tests des indicateurs fins, sur des valeurs calculées à la main."""
import math

import numpy as np
import pandas as pd
import pytest

from pipeline.build import complexity, enrich
from pipeline.sources import eurostat

EDGES = pd.DataFrame([
    {"from": "A", "to": "B", "kind": "critique", "coef_t_par_t": 1.0},
    {"from": "S", "to": "B", "kind": "secondaire", "coef_t_par_t": None},
    {"from": "B", "to": "C", "kind": "critique", "coef_t_par_t": None},
])


def test_prix_unitaires_ignorent_les_annees_hors_periode():
    s = pd.DataFrame({"t": [2020, 2021, 2022], "k": ["A"] * 3, "world_v": [100.0, 300.0, 9e9], "world_q": [1.0, 1.0, 1.0]})
    assert enrich.unit_values(s, [2020, 2021]) == {"A": 200.0}


def test_valeur_ajoutee_aux_prix_mondiaux():
    # B vaut 1 000 USD/t et consomme 1 t de A à 600 USD/t : VA = 40 %. L'intrant secondaire ne compte pas.
    va, meth, d = enrich.va_share("B", EDGES, {"A": 600, "B": 1000}, fallback=0.25)
    assert va == pytest.approx(0.4) and meth.startswith("prix") and d[0]["part_valeur"] == 0.6


def test_valeur_ajoutee_repli_sur_la_branche():
    assert enrich.va_share("C", EDGES, {"B": 1000, "C": 2000}, 0.3)[0] == 0.3   # coefficient manquant
    assert enrich.va_share("A", EDGES, {"A": 600}, 0.8)[0] == 0.8              # matière première


def test_valeur_ajoutee_negative_signalee():
    va, _, _ = enrich.va_share("B", EDGES, {"A": 1200, "B": 1000}, 0.25)
    assert va == pytest.approx(-0.2)
    assert enrich.drc(1.0, 0.1, va, 100) == math.inf


def test_protection_effective_corden():
    # droit de 30 % sur le produit, 10 % sur l'intrant qui pèse 60 % : (30 − 6) / 0,4 = 60 %
    assert enrich.effective_protection(30, [{"hs6": "A", "part_valeur": 0.6}], {"A": 10}) == pytest.approx(60)
    # escalade inversée : 5 % sur le produit, 15 % sur l'intrant → protection négative
    assert enrich.effective_protection(5, [{"hs6": "A", "part_valeur": 0.6}], {"A": 15}) == pytest.approx(-10)
    assert enrich.effective_protection(5, [{"hs6": "A", "part_valeur": 0.6}], {"A": None}) is None


def test_structure_de_cout_et_drc():
    sbs = {"X": {"EMP_NR": 1000, "VAL_OUT_MEUR": 500.0, "GRSINV_TNCA_MEUR": 35.0, "AV_VAL_OUT_PC": 20.0, "ENT_NR": 10}}
    p = {"salaire_net_mensuel_dzd": 40000, "coef_cout_employeur": 1.5, "facteur_productivite": 1.0,
         "taux_depreciation": 0.07, "cout_du_capital": 0.08}
    c = enrich.cost_structure(sbs, "X", "XP", eurusd=1.0, p=p)
    assert c["emplois_par_musd"] == pytest.approx(2.0)            # 1 000 / 500
    assert c["intensite_capital"] == pytest.approx(1.0)           # (35 / 500) / 0,07
    assert c["travail_dzd_par_usd"] == pytest.approx(2.0 / 1e6 * 720000)   # 1,44 DZD par USD
    assert c["capital_usd_par_usd"] == pytest.approx(0.15)
    assert c["capital_par_entreprise_musd"] == pytest.approx(50.0)  # (35 / 10) / 0,07
    assert enrich.drc(1.44, 0.15, 0.2, 144) == pytest.approx((0.01 + 0.15) / 0.2)


def test_branche_parente_si_cellule_confidentielle():
    sbs = {"X": {"VAL_OUT_MEUR": 10.0}, "XP": {"EMP_NR": 30, "VAL_OUT_MEUR": 10.0}}
    p = {"salaire_net_mensuel_dzd": 1, "coef_cout_employeur": 1, "facteur_productivite": 1, "taux_depreciation": 0.1, "cout_du_capital": 0.1}
    c = enrich.cost_structure(sbs, "X", "XP", 1.0, p)
    assert c["emplois_par_musd"] == pytest.approx(3.0) and c["branches"]["emplois"] == "XP"


def test_remplissage_par_difference():
    sbs = {"C222": {"EMP_NR": 100}, "C2221": {"EMP_NR": 20}, "C2222": {"EMP_NR": 30}, "C2223": {"EMP_NR": 10}, "C2229": {}}
    eurostat.fill_by_difference(sbs)
    assert sbs["C2229"]["EMP_NR"] == 40 and sbs["C2229"]["par_difference"] == ["EMP_NR"]


def test_croissance_annuelle():
    assert enrich.growth({2012: 100, 2024: 200}, 2012, 2024) == pytest.approx(2 ** (1 / 12) - 1)
    assert enrich.growth({2012: 0, 2024: 200}, 2012, 2024) is None


def test_complexite_sur_un_monde_jouet():
    # 4 pays, 4 produits ; le pays 1 exporte tout, le pays 4 un seul produit très répandu.
    rows = []
    paniers = {1: ["a", "b", "c", "d"], 2: ["a", "b", "c"], 3: ["a", "b"], 4: ["a"]}
    for c, ps in paniers.items():
        for p in "abcd":
            rows.append({"t": 2022, "country": c, "k": p, "exports": 1e9 if p in ps else 1e6})
    out = complexity.compute(pd.DataFrame(rows), focus=4, min_country=0, min_product=0).set_index("k")
    assert out.loc["d", "pci"] > out.loc["a", "pci"]           # le produit rare est le plus complexe
    assert np.all((out["density"] >= 0) & (out["density"] <= 1))
