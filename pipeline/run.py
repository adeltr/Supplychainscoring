"""Enchaîne le pipeline : python -m pipeline.run

Charge les sources, assemble, valide contre les schémas, écrit data/out/.
Échoue si une valeur n'a pas de qualité déclarée.
"""
from __future__ import annotations

import json
from pathlib import Path

import jsonschema
import pandas as pd
import yaml

from pipeline.build import assemble
from pipeline.build import bayes, complexity, enrich, filieres, network
from pipeline.sources import baci, bea, eurostat, growthlab, nomenclatures, wits, worldbank

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "out"
SCHEMAS = ROOT / "pipeline" / "schemas"


def validate(outputs: dict) -> None:
    for name, data in outputs.items():
        schema = json.loads((SCHEMAS / f"{name}.schema.json").read_text(encoding="utf-8"))
        jsonschema.validate(data, schema)


def main() -> None:
    cfg = yaml.safe_load((ROOT / "config" / "projet.yaml").read_text(encoding="utf-8"))
    print("étape : commerce BACI", flush=True)
    trade = baci.load(cfg["annees_baci"], cfg["pays"]["baci"])
    _, ctry = baci.labels()
    try:   # facultatif : sert seulement à comparer nos calculs HS6 aux valeurs HS4 du Growth Lab
        gl = growthlab.load(cfg["pays"]["iso3"], cfg["annee_growthlab"])
    except FileNotFoundError as exc:
        print(f"Growth Lab absent, comparaison HS4 omise : {exc}")
        gl = pd.DataFrame(columns=["hs4", "distance", "cog", "pci", "export_rca"])
    y0, y1 = cfg["annees_series"]
    print("étape : séries annuelles", flush=True)
    series = baci.load_series(list(range(y0, y1 + 1)), cfg["pays"]["baci"])
    py = cfg["annees_prix"]
    uv = enrich.unit_values(series, list(range(py[0], py[1] + 1)))
    me = cfg["pays"]["baci"]
    imp = trade["imports"]
    imports = imp[imp["country"] == me].groupby("k")["imports"].sum() / len(cfg["annees_baci"])
    # réseau automatique
    cf = yaml.safe_load((ROOT / "config" / "filieres.yaml").read_text(encoding="utf-8"))
    fp = cf["parametres"]
    a, out = bea.use_and_output()
    hs_bea = bea.hs6_to_bea()
    prod, _ = baci.labels()
    labels_en = dict(zip(prod["code"], prod["description"]))
    text = network.TextIndex(labels_en)
    up = network.upstreamness(a, out)
    world = trade["exports"].groupby("k")["exports"].sum() / len(cfg["annees_baci"])
    bec = nomenclatures.hs6_to_bec()
    inter = {k for k, b in bec.items() if b in nomenclatures.BEC_INTERMEDIAIRES}
    memo: dict[str, pd.DataFrame] = {}
    def auto_edges(outputs):
        todo = [p for p in outputs if p not in memo]
        if todo:
            e = network.build_edges(todo, hs_bea, a, world, text, up, uv, seuil=fp["seuil_coef_bea"],
                                    seuil_critique=fp["seuil_critique_bea"], k=fp["intrants_par_branche"],
                                    poids_texte=fp["poids_texte"], intermediaires=inter)
            for p in todo:
                memo[p] = e[e["to"] == p]
        return pd.concat([memo[p] for p in outputs], ignore_index=True) if outputs else network.build_edges([], hs_bea, a, world, text, up, uv)
    print("étape : réseau des filières", flush=True)
    graph = filieres.build(cf, imports, nomenclatures.labels_fr(), labels_en, auto_edges)
    codes = [n["hs6"] for n in graph["nodes"]]
    print("étape : nomenclatures", flush=True)
    hs_nace_auto = nomenclatures.hs6_to_nace()
    manual_nace = pd.read_csv(ROOT / "data" / "manual" / "hs_nace.csv", dtype=str)
    auto_n = hs_nace_auto[hs_nace_auto["hs6"].isin(codes)]
    naces = sorted(set(manual_nace["nace"]) | set(manual_nace["nace_parent"]) | set(auto_n["nace"]) | set(auto_n["nace_parent"])
                   | {c for v in eurostat.CHILDREN.values() for c in v})
    print("étape : complexité et Eurostat", flush=True)
    extra = {
        "complexity": complexity.compute(trade["exports"], cfg["pays"]["baci"]),
        "series": series,
        "sbs": eurostat.fill_by_difference(eurostat.sbs(naces)),
        "eurusd": eurostat.eur_usd(tuple(cfg["annees_baci"])),
        "hs_nace_auto": auto_n,
    }
    extra["nace_labels"] = eurostat.LABELS
    print("étape : droits WITS et assemblage", flush=True)
    outputs = assemble.build_all(cfg, trade, ctry, gl, wits.load(codes),
                                 worldbank.official_rate(cfg["pays"]["iso3"]), baci.rca, extra, graph)
    # probabilité de réussite : calibrée sur les pays (2012 → 2022-2024)
    print("étape : modèle de probabilité", flush=True)
    crit = {}
    for e in outputs["edges"]:
        if e["kind"] == "critique":
            crit.setdefault(e["to"], []).append(e["from"])
    mb = bayes.binary_rca(baci.load([2012], cfg["pays"]["baci"])["exports"])
    ma = bayes.binary_rca(trade["exports"])
    cal = bayes.calibrate(mb, ma, crit, codes)
    # référence : probabilités qu'auraient les produits que l'Algérie produit déjà
    statuses = {n["hs6"]: n["status"] for n in outputs["nodes"]}
    def p_now(n):
        ins = crit.get(n["hs6"], [])
        share = sum(statuses.get(q) == "couvert" for q in ins) / len(ins) if ins else 0.0
        return bayes.probability(cal["coefficients"], n["criteria"]["f_proximite"]["raw"], share, bool(ins))
    locaux = sorted(round(float(p), 5) for n in outputs["nodes"] if n["status"] in ("couvert", "partiel")
                    and (p := p_now(n)) is not None)
    outputs["meta"]["bayes"] = {**cal, "p_produits_locaux": locaux,
        "methode": "Régression logistique sur 149 pays : P(RCA ≥ 1 en 2022-2024 | RCA < 1 en 2012), selon la proximité et la part des intrants critiques produits en 2012."}
    # validation du réseau automatique sur la filière saisie à la main
    pilot = pd.read_csv(ROOT / "data" / "manual" / "nodes.csv", dtype=str)
    pe = pd.read_csv(ROOT / "data" / "manual" / "edges.csv", dtype=str)
    cand = auto_edges(list(pilot[pilot["stage"].astype(int) > 1]["hs6"]))
    keys = ("liens_auto", "liens_critiques_manuels_testables", "precision_vs_manuel", "rappel_critiques")
    v = network.validate(cand, pe, set(pilot["hs6"]))
    vp = network.validate(network.prune(cand, fp["max_critiques_par_produit"], fp["max_secondaires_par_produit"]), pe, set(pilot["hs6"]))
    outputs["meta"]["validation_reseau"] = {**{k: vp[k] for k in keys}, "avant_elagage": {k: v[k] for k in keys}}
    outputs["meta"]["sources"] = [baci.describe(), growthlab.describe(), wits.describe(), eurostat.describe(), bea.describe()]
    validate(outputs)
    OUT.mkdir(parents=True, exist_ok=True)
    for name, data in outputs.items():
        (OUT / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    m = outputs["meta"]
    for f in outputs["filieres"]:
        print(f"  {f['id']:20s} {len(f['noeuds']):4d} nœuds ({len(f['coeur'])} au cœur), {f['importations_coeur_usd'] / 1e9:5.2f} Md USD")
    print("validation du réseau automatique :", outputs["meta"]["validation_reseau"])
    print(f"{len(outputs['nodes'])} nœuds, {len(outputs['edges'])} arêtes, "
          f"{len(outputs['capacities'])} capacités, {len(outputs['criteria'])} critères, "
          f"{len(outputs['firms'])} entreprises")
    print("statuts :", m["decompte_statuts"])
    print("qualité des valeurs :", m["decompte_qualite"])


if __name__ == "__main__":
    main()
