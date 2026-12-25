"""Construction des filières : la plasturgie depuis les saisies manuelles, les
autres depuis le réseau automatique (pipeline/build/network.py).

Rend une table de nœuds (union de toutes les filières), une table de liens
(chaque lien porte la liste de ses filières) et la description des filières.
"""
from __future__ import annotations

from pathlib import Path

import pandas as pd

from pipeline.build import network

ROOT = Path(__file__).resolve().parents[2]
MANUAL = ROOT / "data" / "manual"

# Ressources naturelles exploitées en Algérie (USGS, Minerals Yearbook, Algeria 2019) :
# hydrocarbures, phosphate, minerai de fer, sel, plomb-zinc, baryte, gypse, calcaire, argiles, sable.
RESSOURCES = ("2709", "2710", "2711", "2510", "2601", "2501", "2607", "2608", "2511", "2520", "2521",
              "2505", "2507", "2508", "2517", "2523")
SOURCE_RESSOURCES = "USGS, Minerals Yearbook, Algeria 2019 (https://pubs.usgs.gov/myb/vol3/2019/myb3-2019-algeria.pdf)"
SOURCE_AUTO = "Réseau automatique : BEA 2017 (coefficients techniques) + commerce mondial BACI + intitulés HS"


def stage_label(n: int, nmax: int) -> str:
    if n == 1:
        return "Étape 1 (amont)"
    if n == nmax:
        return f"Étape {n} (aval)"
    return f"Étape {n}"


def build(cfg_f: dict, imports: pd.Series, labels_fr: dict[str, str], labels_en: dict[str, str],
          auto_edges_fn) -> dict:
    """`auto_edges_fn(outputs)` rend les liens candidats pour une liste de produits."""
    p = cfg_f["parametres"]
    manual_nodes = pd.read_csv(MANUAL / "nodes.csv", dtype=str)
    manual_edges = pd.read_csv(MANUAL / "edges.csv", dtype=str)
    pilot = set(manual_nodes["hs6"])
    filieres, node_rows, edge_rows = [], {}, []

    def label(k: str) -> tuple[str, bool]:
        if k in labels_fr:
            return labels_fr[k], False
        return labels_en.get(k, k) + " (intitulé anglais)", True

    for fid, f in cfg_f["filieres"].items():
        if f["source"] == "manuel":
            nodes = list(manual_nodes["hs6"])
            st = dict(zip(manual_nodes["hs6"], manual_nodes["stage"].astype(int)))
            sl = dict(zip(manual_nodes["stage"].astype(int), manual_nodes["stage_label"]))
            for r in manual_nodes.itertuples():
                node_rows.setdefault(r.hs6, {"hs6": r.hs6, "label": r.label, "label_anglais": False,
                    "ressource": float(r.ressource), "ressource_note": r.ressource_note,
                    "note": None if pd.isna(r.note) else r.note, "pilote": True,
                    "frontiere": {}, "etapes": {}, "filieres": []})
                node_rows[r.hs6]["frontiere"][fid] = str(r.frontier).lower() == "true"
            for e in manual_edges.to_dict("records"):
                edge_rows.append({**e, "filiere": fid, "origine": "manuel"})
            fil = {"id": fid, "nom": f["nom"], "source": "manuel", "noeuds": nodes, "coeur": nodes,
                   "etapes_libelles": {str(k): v for k, v in sorted(sl.items())}}
        else:
            seuil = f.get("seuil_import_coeur_usd", p["seuil_import_coeur_usd"])
            excl = tuple(f.get("exclure", []))
            core = [k for k in imports.index if any(k.startswith(x) for x in f["coeur"])
                    and not (excl and k.startswith(excl)) and imports[k] >= seuil]
            core = sorted(core, key=lambda k: -imports[k])
            outputs = core
            cand = auto_edges_fn(outputs)
            # intrants de niveau 1 : on calcule aussi leurs propres intrants
            lvl1 = [q for q in cand["from"].unique() if q not in core]
            cand = pd.concat([cand, auto_edges_fn(lvl1)], ignore_index=True)
            nodes, e = network.filiere_graph(core, cand, imports, p["max_intrants_amont"],
                                             {"max_critiques": p["max_critiques_par_produit"],
                                              "max_secondaires": p["max_secondaires_par_produit"]})
            st = network.stages(nodes, e)
            nmax = max(st.values()) if st else 1
            sl = {n: stage_label(n, nmax) for n in range(1, nmax + 1)}
            for k in nodes:
                lab, en = label(k)
                node_rows.setdefault(k, {"hs6": k, "label": lab, "label_anglais": en, "ressource": None,
                    "ressource_note": None, "note": None, "pilote": k in pilot,
                    "frontiere": {}, "etapes": {}, "filieres": []})
                # hors du cœur : intrant importé, hors filière (comme les catalyseurs de la plasturgie)
                node_rows[k]["frontiere"][fid] = k not in core
            for r in e.to_dict("records"):
                edge_rows.append({"from": r["from"], "to": r["to"], "kind": r["kind"], "source": "AUTO",
                    "note": f"Branche {r['bea_intrant']} → {r['bea_produit']} : {100 * r['coef_bea']:.1f} % de la production (BEA 2017) ; similarité des intitulés {r['similarite']:.2f}",
                    "coef_t_par_t": None, "coef_source": None, "part_valeur": r["part_valeur"],
                    "filiere": fid, "origine": "auto"})
            fil = {"id": fid, "nom": f["nom"], "source": "auto", "noeuds": nodes, "coeur": core,
                   "etapes_libelles": {str(k): v for k, v in sl.items()}}
        for k in nodes:
            node_rows[k]["etapes"][fid] = int(st[k])
            if fid not in node_rows[k]["filieres"]:
                node_rows[k]["filieres"].append(fid)
        fil["importations_coeur_usd"] = round(float(sum(imports.get(k, 0.0) for k in fil["coeur"])))
        filieres.append(fil)

    edges = pd.DataFrame(edge_rows)
    # ressources naturelles (règle générique) pour les nœuds hors saisie manuelle
    crit = edges[edges["kind"] == "critique"].groupby("to")["from"].apply(set).to_dict()
    for k, n in node_rows.items():
        if n["ressource"] is None:
            if k.startswith(RESSOURCES):
                n["ressource"], n["ressource_note"] = 100.0, "Ressource nationale (USGS 2019)"
            elif any(i.startswith(RESSOURCES) for i in crit.get(k, ())):
                n["ressource"], n["ressource_note"] = 50.0, "Un intrant critique est une ressource nationale (USGS 2019)"
            else:
                n["ressource"], n["ressource_note"] = 0.0, "Pas de ressource nationale identifiée"
    return {"nodes": list(node_rows.values()), "edges": edges, "filieres": filieres}
