"""Écrit docs/etape1.md à partir de data/out/ : python -m pipeline.report

Graphe de la filière, statut des nœuds avec leur preuve, fiche de chaque
critère avec sa source et sa couverture. Régénéré à chaque exécution.
"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "out"
FAM = {"faisabilite": "Faisabilité", "cout": "Coût", "valeur": "Valeur"}


def usd(x):
    if x is None:
        return "n.d."
    if x >= 1e9:
        return f"{x / 1e9:,.2f} Md".replace(",", " ").replace(".", ",")
    if x >= 1e6:
        return f"{x / 1e6:,.1f} M".replace(",", " ").replace(".", ",")
    return f"{x / 1e3:,.0f} k".replace(",", " ")


def num(x, d=2):
    return "" if x is None else f"{x:.{d}f}".replace(".", ",")


def main() -> None:
    load = lambda n: json.loads((OUT / f"{n}.json").read_text(encoding="utf-8"))
    nodes, edges, caps, crits, firms, meta = (load(n) for n in
                                              ["nodes", "edges", "capacities", "criteria", "firms", "meta"])
    # rapport de l'étape 1 : filière pilote seulement
    nodes = [n for n in nodes if "plasturgie" in n.get("filieres", ["plasturgie"])]
    ids = {n["hs6"] for n in nodes}
    edges = [e for e in edges if "plasturgie" in e.get("filieres", ["plasturgie"]) and e["from"] in ids and e["to"] in ids]
    label = {n["hs6"]: n["label"] for n in nodes}
    L = [f"# Étape 1 : filière {meta['filiere']}, {meta['pays']}", "",
         f"Généré le {meta['genere_le']} par `python -m pipeline.report`. Commerce : BACI {meta['periode_baci']} "
         f"(moyenne annuelle, USD courants). Pays de référence : {meta['pays_reference']}.", "",
         f"- {len(nodes)} produits HS6, {len(edges)} liens intrant → produit, {len(caps)} capacités, {len(firms)} entreprises.",
         f"- Importations de la filière : {usd(sum(n['imports_usd']['raw'] or 0 for n in nodes))} USD par an.",
         "- Statuts : " + ", ".join(f"{sum(n['status'] == k for n in nodes)} {k}" for k in ("couvert", "partiel", "manquant", "absent")) + ".",
         "", "## 1. Graphe de la filière", "", "```mermaid", "flowchart LR"]
    stages = sorted({(n["stage"], n["stage_label"]) for n in nodes})
    for s, lab in stages:
        L.append(f'  subgraph S{s}["{lab}"]')
        L += [f'    N{n["hs6"]}["{n["label"]}<br/>{n["hs6"]} · {n["status"]}"]' for n in nodes if n["stage"] == s]
        L.append("  end")
    L += [f'  N{e["from"]} {"-->" if e["kind"] == "critique" else "-.->"} N{e["to"]}' for e in edges]
    L += ["```", "", "Trait plein : intrant critique. Pointillé : intrant secondaire.", "",
          "## 2. Statut des nœuds", "",
          "Couvert : RCA ≥ 1. Partiel : production locale attestée par une source publique. "
          "Manquant : importé, sans production attestée. Absent : ni importé ni produit. "
          "« À vérifier » signale un statut que les sources ne tranchent pas.", "",
          "| HS6 | Produit | Étape | Statut | RCA | RCA hors hydroc. | Importations (USD) | Exportations (USD) | Droit | Preuve |",
          "|---|---|---|---|--:|--:|--:|--:|--:|---|"]
    for n in nodes:
        ev = n["status_evidence"]
        src = " ".join(f"[{s['id']}]({s['url']})" for s in ev["sources"])
        st = n["status"] + (" (à vérifier)" if n["a_verifier"] else "") + (" · hors filière" if n["frontier"] else "")
        L.append(f"| {n['hs6']} | {n['label']} | {n['stage']} | {st} | {num(ev['rca'])} | {num(ev['rca_hors_27'])} | "
                 f"{usd(n['imports_usd']['raw'])} | {usd(ev['exports_usd'])} | "
                 f"{'' if n['tarif']['raw'] is None else str(int(n['tarif']['raw'])) + ' %'} | {ev['regle']}. {ev['note'] or ''} {src} |")
    L += ["", "## 3. Liens intrant → produit", "", "| Intrant | Produit | Type | Justification |", "|---|---|---|---|"]
    L += [f"| {label[e['from']]} | {label[e['to']]} | {e['kind']} | {e['note']} |" for e in edges]
    L += ["", "Sources des liens : " + "; ".join(sorted({e["source"] for e in edges})) +
          ". Ces ouvrages de référence n'ont pas été consultés en ligne dans cette session : les liens sont à faire relire par un ingénieur procédés.",
          "", "## 4. Capacités non marchandes", "", "| Capacité | Type | État | Requise par | Preuve |", "|---|---|---|---|---|"]
    for c in caps:
        src = " ".join(f"[{s['id']}]({s['url']})" for s in c["sources"])
        L.append(f"| {c['label']} | {c['type']} | {c['state']} | {len(c['required_by'])} produits | {c['note']} {src} |")
    L += ["", "## 5. Fiches des critères", ""]
    for c in crits:
        cov = [n["criteria"].get(c.get("champ", c["id"])) for n in nodes if not n["frontier"]]
        q = {}
        for v in cov:
            if v is not None:
                q[v["quality"]] = q.get(v["quality"], 0) + 1
        couverture = (", ".join(f"{k} : {v}" for k, v in q.items()) + f" (sur {len(cov)} nœuds)") if c["type"] == "donnee" \
            else "calculé par le moteur à partir du graphe et des données ci-dessus"
        s = c["source"]
        L += [f"### {c['libelle']} (`{c['id']}`)", "",
              f"- **Famille** : {FAM[c['famille']]}. **Type** : {'donnée' if c['type'] == 'donnee' else 'calculé'}. "
              f"**Sens** : {'plus haut = plus favorable' if c['sens'] == 'plus_haut_plus_favorable' else 'plus bas = plus favorable'}. "
              f"**Poids par défaut** : {c['poids_defaut']}. **Normalisation** : {c['normalisation']['methode']}.",
              f"- **Définition** : {c['definition']}", f"- **Formule** : {c['formule']}",
              f"- **Source** : {s['nom']}" + (f", <{s['url']}>" if s.get("url") else "") + (f", {s['millesime']}" if s.get("millesime") else "") + ".",
              f"- **Couverture** : {couverture}.", f"- **Limites** : {c['limites']}", ""]
    L += ["## 6. Avertissements", ""] + [f"- {a}" for a in meta["avertissements"]] + [""]
    (ROOT / "docs" / "etape1.md").write_text("\n".join(L), encoding="utf-8")
    print("docs/etape1.md écrit")


if __name__ == "__main__":
    main()
