# Chaînes de valeur Algérie

Outil d'aide à la décision sur la politique d'importation et d'investissement industriel de l'Algérie : un modèle de scoring configurable et une visualisation des chaînes de valeur. Il répond à trois questions : quels produits importés laisser entrer ou faciliter ; quels produits fabriquer localement, dans quel ordre et avec quel instrument ; quelles entreprises algériennes sont les mieux placées pour chacun.

Vingt-trois filières, 1 182 produits HS6, 86 % des importations algériennes : la pétrochimie et plasturgie (graphe saisi à la main et sourcé, 60 produits HS6) et vingt-deux filières à réseau automatique (céréales, lait, oléagineux et sucre, sidérurgie, aluminium et cuivre, matériaux de construction, papier, pharmacie, textile, électrique, automobile, engrais, machines, viandes et poisson, fruits et légumes, café et boissons, chimie, savons et cosmétiques, caoutchouc, bois et meubles, électronique, instruments). Pays de référence : Égypte. Données publiques : BACI 2012-2024 (CEPII), Growth Lab 2024, WITS 2023, Banque mondiale, Eurostat SBS 2022 et Comext, ONS 2022, BEA 2017 (tableaux entrées-sorties détaillés), Census (HS → NAICS), ONU (HS → CPC → CITI).

> **Réseaux automatiques.** Aucun réseau produit-produit publié n'est diffusé. Hors plasturgie, les liens intrant → produit sont construits à partir des tableaux entrées-sorties américains, du commerce mondial et des intitulés HS (méthode et validation : `docs/reseau.md`). Ils retrouvent environ 60 % des liens critiques de la plasturgie : c'est un premier jet à faire relire par des experts.

> **Estimations.** Emplois, investissement initial et DRC n'ont pas de source algérienne publique : ils sont estimés sur la structure des branches de l'UE (Eurostat) et le salaire moyen algérien (ONS). Chaque valeur porte sa qualité (réelle, estimée, non disponible) et l'interface l'affiche.

## Démarrage

```bash
pip install pandas networkx pyyaml jsonschema pytest pyarrow
npm install
```

Les fichiers bruts (non versionnés) vont dans `data/raw/` : BACI `BACI_HS12_V202601.zip` (CEPII) dans `data/raw/baci/`, Growth Lab `hs12_country_product_year_4.csv` dans `data/raw/growthlab/`, BEA `AllTablesIO.zip` dans `data/raw/bea/`, Census `impconcord16.xls` dans `data/raw/census/`. Les droits WITS, le taux de change et les données Eurostat sont téléchargés automatiquement. Le chargeur indique l'adresse de chaque fichier manquant.

```bash
python3 -m pipeline.download   # sources brutes volumineuses → data/raw/
python3 -m pipeline.run        # sources → data/out/*.json
python3 -m pipeline.report     # data/out → docs/etape1.md
npm run build                  # interface → dist/chaines-de-valeur-algerie.html (autonome) et dist/site/ (publiable)
```

**Site public :** https://adeltr.github.io/Supplychainscoring/ (déployé par `.github/workflows/pages.yml` à chaque push sur la branche par défaut).

L'interface est aussi une page autonome (données incluses) : ouvrir `dist/chaines-de-valeur-algerie.html`. Pour développer : `npm run serve`, puis `http://localhost:8765/web/`.

## Tests

```bash
python3 -m pytest pipeline/tests
npm test
node web/tests/e2e.mjs
```

## Structure

| Dossier | Contenu |
|---|---|
| `config/` | `projet.yaml` (cadrage, seuils, paramètres), `presets.yaml` (préréglages), `filieres.yaml` (filières et paramètres du réseau automatique) |
| `criteria/` | une fiche YAML par critère |
| `data/manual/` | saisies à la main, sourcées : nœuds, liens et coefficients techniques, capacités, statuts, entreprises, correspondance HS6 → NACE, sources |
| `data/out/` | JSON produits par le pipeline, lus par le moteur |
| `pipeline/` | Python : `sources/` (BACI, Growth Lab, WITS, Banque mondiale, Eurostat), `build/` (assemblage, complexité HS6, indicateurs fins), `schemas/` (V1 et V2), `tests/` |
| `engine/` | JavaScript sans dépendance : score, contraintes, séquençage, instruments, scénarios, comparaison, Monte Carlo |
| `web/` | interface et test de bout en bout |
| `docs/` | plan, étape 1, décisions, note méthodologique, recette, captures |
| `prompts/` | les prompts d'exécution de chaque phase |

## Ajouter un critère

1. Écrire `criteria/<id>.yaml`.
2. Critère de type `donnee` : produire `node.criteria[<id>]` dans `pipeline/build/assemble.py`. Critère de type `calcule` : écrire `engine/criteria/<id>.js` qui exporte `{ compute(node, ctx) }`.
3. `python3 -m pipeline.run && npm run build`.

Le moteur et l'interface le prennent sans autre modification (vérifié par un test).

## Ajouter une filière

Ajouter une entrée dans `config/filieres.yaml` (nom et positions HS du cœur), relancer le pipeline. Le réseau est construit automatiquement. Pour le remplacer par un graphe expert, saisir la filière comme la plasturgie (`data/manual/`).

## Changer de filière pilote

Remplacer `data/manual/nodes.csv`, `edges.csv`, `capacities.csv`, `status_manual.csv`, `firms.csv` et `hs_nace.csv`, ajuster `config/projet.yaml`, relancer le pipeline. Le code ne dépend pas de la filière.

## Principes

- Aucune restriction d'un intrant n'est recommandée sans chiffrer l'impact sur ses utilisateurs algériens.
- Chaque maillon est évalué avec ses intrants.
- Les entreprises forment une liste d'éligibilité classée et justifiée, jamais une désignation.
- Aucune donnée inventée : chaque valeur porte sa qualité (réelle, estimée, démo, non disponible).
