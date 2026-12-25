"""Assemble les sources et les saisies manuelles en JSON pour le moteur.

Règle : aucune valeur n'est comblée. Une valeur absente sort avec
raw = None et quality = "missing".
"""
from __future__ import annotations

import datetime as dt
import math
from pathlib import Path

import networkx as nx
import pandas as pd
import yaml

from pipeline.build import enrich

ROOT = Path(__file__).resolve().parents[2]
MANUAL = ROOT / "data" / "manual"

UE = ["AUT", "BEL", "BGR", "HRV", "CYP", "CZE", "DNK", "EST", "FIN", "FRA", "DEU", "GRC",
      "HUN", "IRL", "ITA", "LVA", "LTU", "LUX", "MLT", "NLD", "POL", "PRT", "ROU", "SVK",
      "SVN", "ESP", "SWE"]
AFRIQUE = ["AGO", "BEN", "BWA", "BFA", "BDI", "CPV", "CMR", "CAF", "TCD", "COM", "COG", "COD",
           "CIV", "DJI", "EGY", "GNQ", "ERI", "SWZ", "ETH", "GAB", "GMB", "GHA", "GIN", "GNB",
           "KEN", "LSO", "LBR", "LBY", "MDG", "MWI", "MLI", "MRT", "MUS", "MAR", "MOZ", "NAM",
           "NER", "NGA", "RWA", "STP", "SEN", "SYC", "SLE", "SOM", "ZAF", "SSD", "SDN", "TZA",
           "TGO", "TUN", "UGA", "ZMB", "ZWE"]


def val(raw, source, year, quality, **extra) -> dict:
    """Valeur traçable. raw None impose quality = missing."""
    if raw is None or (isinstance(raw, float) and pd.isna(raw)):
        return {"raw": None, "source": source, "year": year, "quality": "missing", **extra}
    return {"raw": float(raw), "source": source, "year": year, "quality": quality, **extra}


def status_rule(rca: float, exports: float, imports: float, manual: str | None,
                stage: int, seuils: dict) -> tuple[str, bool, str]:
    """Statut d'un nœud. Rend (statut, a_verifier, règle appliquée)."""
    s_imp = seuils["importations_significatives_usd"]
    base = "manquant" if imports >= s_imp else "absent"
    if rca >= seuils["rca_couvert"]:
        return "couvert", False, "RCA ≥ 1"
    if manual == "oui":
        return "partiel", False, "production locale attestée par une source publique"
    if manual == "incertain":
        return base, True, "production locale incertaine : sources contradictoires"
    if manual == "non":
        return base, False, "pas de production locale selon les sources citées"
    if exports >= seuils["exportations_partiel_usd"]:
        return "partiel", True, "exportations observées, sans autre source"
    if stage >= 5 and base == "manquant":
        return base, True, "aucune source trouvée ; production locale plausible (transformation)"
    return base, False, "importations seules" if base == "manquant" else "ni importé ni produit"


def drc_inputs(cs: dict, va: float | None, va_meth: str, eu_src: str | None) -> dict:
    """Composantes du DRC indicatif. Le taux de change est appliqué par le moteur."""
    t, k = cs.get("travail_dzd_par_usd"), cs.get("capital_usd_par_usd")
    if t is None or k is None or va is None:
        return {"travail_dzd_par_usd": None, "capital_usd_par_usd": None, "va_part": None,
                "quality": "missing", "source": None, "methode_va": va_meth}
    return {"travail_dzd_par_usd": round(t, 5), "capital_usd_par_usd": round(k, 5),
            "va_part": None if math.isinf(va) else round(va, 4), "quality": "estimated",
            "source": f"{eu_src} ; salaire ONS 2022 ; VA : {va_meth}", "methode_va": va_meth}


def check_graph(nodes: pd.DataFrame, edges: pd.DataFrame) -> list[str]:
    """Contrôles de structure. Rend la liste des anomalies (vide si tout va bien)."""
    errs = []
    st = nodes.set_index("hs6")["stage"]
    g = nx.DiGraph()
    g.add_nodes_from(nodes["hs6"])
    for a, b in zip(edges["from"], edges["to"]):
        if a not in st.index or b not in st.index:
            errs.append(f"arête {a}→{b} : extrémité inconnue")
            continue
        if st[a] >= st[b]:
            errs.append(f"arête {a}→{b} : étape non croissante")
        g.add_edge(a, b)
    if not nx.is_directed_acyclic_graph(g):
        errs.append("le graphe contient un cycle")
    errs += [f"nœud isolé : {n}" for n in g if g.degree(n) == 0]
    bad = edges[~edges["kind"].isin(["critique", "secondaire"])]
    errs += [f"type d'arête inconnu : {k}" for k in bad["kind"]]
    return errs


def build_criteria(folder: Path) -> list[dict]:
    """Compile criteria/*.yaml. Tout fichier présent est pris, sans liste à tenir."""
    required = {"id", "famille", "libelle", "definition", "formule", "source", "type",
                "normalisation", "sens", "poids_defaut", "limites"}
    out = []
    for f in sorted(folder.glob("*.yaml")):
        c = yaml.safe_load(f.read_text(encoding="utf-8"))
        missing = required - set(c)
        if missing:
            raise ValueError(f"{f.name} : clés manquantes {sorted(missing)}")
        if c["id"] != f.stem:
            raise ValueError(f"{f.name} : id {c['id']} différent du nom de fichier")
        if c["famille"] not in ("faisabilite", "cout", "valeur"):
            raise ValueError(f"{f.name} : famille inconnue")
        if not 1 <= c["poids_defaut"] <= 5:
            raise ValueError(f"{f.name} : poids hors de 1-5")
        c.setdefault("actif_par_defaut", True)
        for k in ("definition", "limites", "formule"):
            c[k] = " ".join(str(c[k]).split())
        out.append(c)
    order = {"faisabilite": 0, "cout": 1, "valeur": 2}
    return sorted(out, key=lambda c: (order[c["famille"]], c["id"]))


def build_firms(firms: pd.DataFrame, nodes: pd.DataFrame, edges: pd.DataFrame,
                sources: dict) -> list[dict]:
    """Portefeuilles et proximité entreprise × nœud, décomposée en raisons."""
    split = lambda s: [x for x in str(s).split(";") if x and x != "nan"]
    parents = edges.groupby("to")["from"].apply(list).to_dict()
    children = edges.groupby("from")["to"].apply(list).to_dict()
    label = nodes.set_index("hs6")["label"].to_dict()
    out = []
    for r in firms.itertuples():
        prod, imp, exp, proj = split(r.products), split(r.imported_inputs), split(r.exports), split(r.projets)
        prox = {}
        for n in nodes["hs6"]:
            pts, why = 0, []
            if n in prod:
                pts, why = 100, ["fabrique déjà ce produit"]
            else:
                if n in proj:
                    pts += 50; why.append("projet annoncé sur ce produit (+50)")
                made_inputs = [p for p in parents.get(n, []) if p in prod]
                if made_inputs:
                    pts += 30; why.append("fabrique un intrant du produit : " + ", ".join(label[p] for p in made_inputs) + " (+30)")
                if n in imp:
                    pts += 30; why.append("importe ce produit comme intrant : intérêt à l'intégrer (+30)")
                elif any(c in prod for c in children.get(n, [])):
                    pts += 30; why.append("fabrique un produit qui l'utilise (+30)")
                same = [p for p in prod if p[:4] == n[:4]]
                if same:
                    pts += 25; why.append("fabrique un produit de la même position HS4 : " + ", ".join(label[p] for p in same) + " (+25)")
                if pts and exp:
                    pts += 10; why.append("exporte déjà (+10)")
            if pts:
                prox[n] = {"score": min(pts, 100), "reasons": why}
        out.append({
            "id": r.id, "name": r.name, "statut": r.statut, "products": prod,
            "imported_inputs": imp, "exports": exp, "projets": proj,
            "financial_capacity": {"raw": None, "quality": "missing", "source": None},
            "proximity": prox,
            "sources": [sources[s] for s in split(r.sources) if s in sources],
            "note": None if pd.isna(r.note) else r.note,
        })
    return out


def manual_graph() -> dict:
    """Graphe de la seule filière saisie à la main (même forme que filieres.build)."""
    nodes = pd.read_csv(MANUAL / "nodes.csv", dtype=str)
    edges = pd.read_csv(MANUAL / "edges.csv", dtype=str)
    fid = "plasturgie"
    out_nodes = [{"hs6": r.hs6, "label": r.label, "label_anglais": False, "ressource": float(r.ressource),
                  "ressource_note": r.ressource_note, "note": None if pd.isna(r.note) else r.note,
                  "pilote": True, "frontiere": {fid: str(r.frontier).lower() == "true"},
                  "etapes": {fid: int(r.stage)}, "filieres": [fid]} for r in nodes.itertuples()]
    edges = edges.assign(filiere=fid, origine="manuel")
    sl = dict(zip(nodes["stage"].astype(int), nodes["stage_label"]))
    fil = [{"id": fid, "nom": "Pétrochimie et plasturgie", "source": "manuel", "noeuds": list(nodes["hs6"]),
            "coeur": list(nodes["hs6"]), "etapes_libelles": {str(k): v for k, v in sorted(sl.items())},
            "importations_coeur_usd": None}]
    return {"nodes": out_nodes, "edges": edges, "filieres": fil}


def build_all(cfg: dict, trade: dict, ctry: pd.DataFrame, gl: pd.DataFrame,
              tarifs: dict, taux_officiel: dict | None, rca_fn, extra: dict | None = None,
              graph: dict | None = None) -> dict:
    """Construit toutes les sorties à partir de tables déjà chargées."""
    graph = graph or manual_graph()
    gnodes = graph["nodes"]
    gedges = graph["edges"]
    pilot_nodes = pd.read_csv(MANUAL / "nodes.csv", dtype={"hs6": str})
    pilot_set = set(pilot_nodes["hs6"])
    pilot_stage = dict(zip(pilot_nodes["hs6"], pilot_nodes["stage"].astype(int)))
    pilot_stage_label = dict(zip(pilot_nodes["hs6"], pilot_nodes["stage_label"]))
    manual_edges = gedges[gedges["origine"] == "manuel"].drop_duplicates(["from", "to"])
    auto_edges = gedges[(gedges["origine"] == "auto") & ~gedges["to"].isin(pilot_set)].drop_duplicates(["from", "to"])
    edges = pd.concat([manual_edges, auto_edges], ignore_index=True)   # liens servant aux calculs de valeur
    caps = pd.read_csv(MANUAL / "capacities.csv", dtype=str)
    manual = pd.read_csv(MANUAL / "status_manual.csv", dtype=str).set_index("hs6")
    src = pd.read_csv(MANUAL / "sources.csv", dtype=str)
    edge_src = pd.read_csv(MANUAL / "edge_sources.csv", dtype=str).set_index("code")
    firms = pd.read_csv(MANUAL / "firms.csv", dtype=str)
    hs_nace = pd.read_csv(MANUAL / "hs_nace.csv", dtype=str).set_index("hs6")
    extra = extra or {}
    if "hs_nace_auto" in extra:
        auto_n = extra["hs_nace_auto"].set_index("hs6")
        auto_n = auto_n[~auto_n.index.isin(hs_nace.index)]
        labs = extra.get("nace_labels", {})
        auto_n = auto_n.assign(libelle_nace=auto_n["nace"].map(lambda c: labs.get(c, c)),
                               note="HS 2012 → CPC 2.1 → CITI rév. 4 (ONU), groupe NACE")
        hs_nace = pd.concat([hs_nace, auto_n[["nace", "nace_parent", "libelle_nace", "note"]]])
    sources = {r.id: {"id": r.id, "titre": r.titre, "url": r.url, "date": r.date, "nature": r.nature}
               for r in src.itertuples()}
    sources["BACI"] = {"id": "BACI", "titre": "BACI (CEPII), HS 2012, V202601",
                       "url": "https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37",
                       "date": "2026-01", "nature": "base de données"}
    by_hs6 = {n["hs6"]: n for n in gnodes}
    for f in graph["filieres"]:
        fn = pd.DataFrame({"hs6": f["noeuds"], "stage": [by_hs6[k]["etapes"][f["id"]] for k in f["noeuds"]]})
        fe = gedges[gedges["filiere"] == f["id"]]
        errs = [x for x in check_graph(fn, fe) if not x.startswith("nœud isolé") or f["source"] == "manuel"]
        if errs:
            raise ValueError(f"graphe invalide ({f['id']}) :\n" + "\n".join(errs[:20]))

    years = cfg["annees_baci"]; ny = len(years); period = f"{years[0]}-{years[-1]}"
    me, ref = cfg["pays"]["baci"], cfg["pays_reference"]["baci"]
    iso = ctry.set_index("country_code")["country_iso3"].to_dict()
    name = ctry.set_index("country_code")["country_name"].to_dict()
    ex, im, bi = trade["exports"], trade["imports"], trade["bilateral"]
    exp_c = ex.groupby(["country", "k"])["exports"].sum() / ny
    imp_c = im.groupby(["country", "k"])["imports"].sum() / ny
    r_all = rca_fn(ex).groupby(["country", "k"])["rca"].sum() / ny
    r_h27 = rca_fn(ex, "27").groupby(["country", "k"])["rca"].sum() / ny
    get = lambda s, c, k: float(s.get((c, k), 0.0))
    imp_bi = bi[bi["j"] == me].groupby(["k", "i"])["v"].sum() / ny
    ue = {c for c, i in iso.items() if i in UE}
    afr = {c for c, i in iso.items() if i in AFRIQUE}
    gl = gl.set_index("hs4")
    BACI, GL = "BACI (CEPII) HS 2012", "Growth Lab, Atlas (HS 12), niveau HS4"
    CX = "Calculé sur BACI au niveau HS6 (méthode Hidalgo-Hausmann)"
    EU = "Eurostat SBS (sbs_ovw_act), UE à 27, branche NACE"
    cx = extra["complexity"].set_index("k") if "complexity" in extra else None
    series = extra.get("series")
    py = cfg.get("annees_prix", years)
    uv = enrich.unit_values(series, list(range(py[0], py[1] + 1))) if series is not None else {}
    sbs, eurusd, drcp = extra.get("sbs", {}), extra.get("eurusd"), cfg.get("drc")
    rate = (taux_officiel or {}).get("valeur")
    y0, y1 = cfg.get("annees_series", [years[0], years[-1]])
    tariff_of = {k: (t or {}).get("taux_pct") for k, t in tarifs.items()}

    # index par produit, construits une fois (au lieu d'un balayage par produit)
    imp_bi_by_k = {k: g.droplevel(0) for k, g in imp_bi.groupby(level=0)}
    exp_by_k = {k: g.droplevel("k") for k, g in exp_c.groupby(level="k")}
    rca_by_k = {k: g.droplevel("k") for k, g in r_all.groupby(level="k")}
    afr_imp_by_k = imp_c[imp_c.index.get_level_values("country").isin(afr - {me})].groupby(level="k").sum().to_dict()
    series_by_k = {k: g.set_index("t") for k, g in series.groupby("k")} if series is not None else {}
    out_nodes = []
    for gn in gnodes:
        k = gn["hs6"]
        first = gn["filieres"][0]
        stage = pilot_stage.get(k, gn["etapes"][first])
        n = pd.Series({"label": gn["label"], "stage": stage,
                       "stage_label": pilot_stage_label.get(k) or next(f for f in graph["filieres"] if f["id"] == first)["etapes_libelles"][str(stage)],
                       "frontier": gn["frontiere"].get("plasturgie", gn["frontiere"].get(first, False)),
                       "note": gn["note"], "ressource": gn["ressource"], "ressource_note": gn["ressource_note"]})
        imports, exports = get(imp_c, me, k), get(exp_c, me, k)
        rca = get(r_all, me, k)
        man = manual.loc[k] if k in manual.index else None
        status, verif, regle = status_rule(rca, exports, imports,
                                           None if man is None else man["production_locale"],
                                           int(n.stage) if k in pilot_set else 0, cfg["seuils"])
        by = imp_bi_by_k[k].sort_values(ascending=False) if k in imp_bi_by_k else pd.Series(dtype=float)
        tot = float(by.sum())
        # échelle : médiane des exportations des pays exportateurs avec avantage comparatif
        xk = exp_by_k.get(k, pd.Series(dtype=float))
        rk = rca_by_k.get(k, pd.Series(dtype=float))
        big = xk[(xk >= 10e6) & (rk.reindex(xk.index).fillna(0) >= 1)]
        eme = imports / float(big.median()) if len(big) and imports > 0 else None
        afr_imp = float(afr_imp_by_k.get(k, 0.0))
        g = gl.loc[k[:4]] if k[:4] in gl.index else None
        h = cx.loc[k] if cx is not None and k in cx.index else None
        t = tarifs.get(k)
        nc = hs_nace.loc[k] if k in hs_nace.index else None
        cs = enrich.cost_structure(sbs, nc["nace"], nc["nace_parent"], eurusd, drcp) if (nc is not None and sbs and eurusd and drcp) else {}
        va, va_meth, va_in = enrich.va_share(k, edges, uv, cs.get("va_part_branche"))
        tpe = enrich.effective_protection(None if t is None else t["taux_pct"], va_in, tariff_of)
        drc_off = enrich.drc(cs.get("travail_dzd_par_usd"), cs.get("capital_usd_par_usd"), va, rate)
        if series is not None:
            sk = series_by_k.get(k, pd.DataFrame(columns=["imports", "exports"]))
            imp_s = {int(y): round(float(v)) for y, v in sk["imports"].items()}
            exp_s = {int(y): round(float(v)) for y, v in sk["exports"].items()}
        else:
            imp_s = exp_s = {}
        eu_src = None if nc is None else f"{EU} {nc['nace']} ({nc['libelle_nace']})"
        out_nodes.append({
            "hs6": k, "label": n.label, "label_anglais": gn["label_anglais"], "stage": int(n.stage), "stage_label": n.stage_label,
            "frontier": bool(n.frontier), "filieres": gn["filieres"], "etapes": gn["etapes"], "frontiere": gn["frontiere"],
            "capacites_recensees": k in pilot_set,
            "note": None if n.note is None or (isinstance(n.note, float) and pd.isna(n.note)) else n.note,
            "status": status, "a_verifier": bool(verif),
            "status_evidence": {
                "regle": regle, "rca": round(rca, 3),
                "rca_hors_27": None if k.startswith("27") else round(get(r_h27, me, k), 3),
                "rca_reference": round(get(r_all, ref, k), 3),
                "exports_usd": round(exports),
                "production_locale": None if man is None else man["production_locale"],
                "sources": [] if man is None else [sources[s] for s in man["sources"].split(";") if s in sources],
                "note": None if man is None else man["note"],
            },
            "imports_usd": val(round(imports), BACI, period, "real"),
            "series": {"imports": imp_s, "exports": exp_s, "croissance_imports": enrich.growth(imp_s, y0, y1),
                       "periode": f"{y0}-{y1}"},
            "prix_unitaire_usd_t": None if k not in uv else round(uv[k]),
            "nace": None if nc is None else {"code": nc["nace"], "libelle": nc["libelle_nace"], "parent": nc["nace_parent"]},
            "valeur_ajoutee": {"part": None if va is None or math.isinf(va) else round(va, 3), "methode": va_meth,
                               "intrants": va_in},
            "protection_effective_pct": None if tpe is None else round(tpe, 1),
            "fournisseurs": [{"pays": name.get(c, str(c)), "part": round(v / tot, 3)} for c, v in by.head(5).items()] if tot else [],
            "tarif": val(None if t is None else t["taux_pct"], "WITS-TRAINS, droit moyen simple appliqué",
                         None if t is None else t["annee"], "real"),
            "juridique": {
                "part_ue": val(None if not tot else round(float(by[by.index.isin(ue)].sum()) / tot, 3), BACI, period, "real"),
                "part_afrique": val(None if not tot else round(float(by[by.index.isin(afr)].sum()) / tot, 3), BACI, period, "real"),
            },
            "criteria": {
                "f_proximite": val(None if h is None else h["density"], CX + " : densité", period, "real",
                                   growthlab_hs4=None if g is None else round(1 - g["distance"], 3)),
                "v_pci": val(None if h is None else h["pci"], CX + " : PCI", period, "real",
                             growthlab_hs4=None if g is None else round(g["pci"], 3)),
                "v_opportunity_gain": val(None if h is None else h["cog"], CX + " : gain d'opportunité", period, "real",
                                          growthlab_hs4=None if g is None else round(g["cog"], 3)),
                "f_marche_eme": val(eme, BACI + " ; échelle = médiane des exportateurs avec RCA ≥ 1", period, "estimated"),
                "f_ressources": val(n.ressource, ("Jugement documenté : " if k in pilot_set else "Règle générique : ") + str(n.ressource_note), 2026, "estimated"),
                "v_export_zlecaf": val(round(afr_imp), BACI + " ; importations des pays africains hors Algérie", period, "real"),
                "c_investissement": val(cs.get("capital_par_entreprise_musd"), None if eu_src is None else eu_src + " : investissement corporel annuel par entreprise, divisé par le taux de dépréciation (M USD)",
                                        2022, "estimated", branche=cs.get("branches", {}).get("capital_entreprise"),
                                        intensite_capital=None if cs.get("intensite_capital") is None else round(cs["intensite_capital"], 3)),
                "v_emplois": val(cs.get("emplois_par_musd"), None if eu_src is None else eu_src + " : personnes occupées par million de dollars de production",
                                 2022, "estimated", branche=cs.get("branches", {}).get("emplois")),
            },
            "drc_inputs": drc_inputs(cs, va, va_meth, eu_src),
            "demo": None,
        })

    from pipeline.build.filieres import SOURCE_AUTO
    num = lambda v: None if v is None or (isinstance(v, float) and pd.isna(v)) or v == "" else float(v)
    out_edges = []
    for (a, b, orig), grp in gedges.groupby(["from", "to", "origine"], sort=False):
        e = grp.iloc[0]
        out_edges.append({"from": a, "to": b, "kind": e["kind"], "origine": orig,
                          "filieres": sorted(grp["filiere"].unique().tolist()),
                          "source": edge_src.loc[e["source"], "reference"] if orig == "manuel" else SOURCE_AUTO,
                          "source_verifiee_en_ligne": False, "note": e["note"],
                          "coef_t_par_t": num(e.get("coef_t_par_t")),
                          "coef_source": None if pd.isna(e.get("coef_source")) else e["coef_source"],
                          "part_valeur": num(e.get("part_valeur"))})
    out_caps = [{"id": c.id, "type": c.type, "label": c.label, "state": c.state,
                 "required_by": c.required_by.split(";"),
                 "sources": [sources[s] for s in str(c.sources).split(";") if s in sources],
                 "note": c.note} for c in caps.itertuples()]
    criteria = build_criteria(ROOT / "criteria")
    out_firms = build_firms(firms, pilot_nodes, manual_edges, sources)

    presets = yaml.safe_load((ROOT / "config" / "presets.yaml").read_text(encoding="utf-8"))
    counts: dict[str, int] = {}
    for n in out_nodes:
        for v in list(n["criteria"].values()) + [n["imports_usd"], n["tarif"], n["drc_inputs"]]:
            counts[v["quality"]] = counts.get(v["quality"], 0) + 1
    meta = {
        "genere_le": dt.date.today().isoformat(),
        "pays": cfg["pays"]["nom"], "filiere": cfg["filiere_pilote"]["nom"],
        "filieres": [{k: v for k, v in f.items() if k not in ("noeuds", "coeur")} | {"nb_noeuds": len(f["noeuds"]), "nb_coeur": len(f["coeur"])} for f in graph["filieres"]],
        "pays_reference": cfg["pays_reference"]["nom"], "nomenclature": cfg["nomenclature"],
        "periode_baci": period,
        "taux_change": {"officiel": taux_officiel or {"valeur": None, "annee": None, "source": None},
                        "parallele": cfg["taux_change"]["parallele"]},
        "parametres": cfg["parametres"], "seuils": cfg["seuils"], "demo": cfg["demo"],
        "drc": drcp, "eur_usd": eurusd,
        "donnee_manquante": cfg["donnee_manquante"],
        "presets": presets,
        "decompte_qualite": counts,
        "decompte_statuts": pd.Series([n["status"] for n in out_nodes]).value_counts().to_dict(),
        "importations_filiere_usd": round(sum(n["imports_usd"]["raw"] for n in out_nodes)),
        "importations_pays_usd": round(float(imp_c.xs(me, level="country").sum())),
        "avertissements": [
            "Réseaux publiés non diffusés (O'Clery et al. 2025, Fessina et al. 2025, Karbevska et Hidalgo 2025) : la plasturgie est saisie à la main ; les autres filières utilisent un réseau automatique (BEA 2017 + commerce BACI + intitulés), à faire valider par des experts.",
            "Proximité, complexité et gain d'opportunité recalculés au niveau HS6 sur BACI ; la valeur HS4 du Growth Lab est conservée pour comparaison.",
            "Emplois, intensité en capital et DRC estimés sur la structure des branches de l'UE (Eurostat) et le salaire moyen algérien (ONS 2022) : ordres de grandeur, pas des mesures algériennes.",
            "Taux de change parallèle : à saisir par l'utilisateur.",
        ],
    }
    return {"nodes": out_nodes, "edges": out_edges, "capacities": out_caps,
            "criteria": criteria, "firms": out_firms, "meta": meta, "filieres": graph["filieres"]}
