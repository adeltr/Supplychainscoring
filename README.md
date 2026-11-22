# Chaînes de valeur Algérie

Outil d'aide à la décision sur la politique d'importation et d'investissement industriel de l'Algérie : un modèle de scoring configurable et une visualisation des chaînes de valeur. Il répond à trois questions : quels produits importés laisser entrer ou faciliter ; quels produits fabriquer localement, dans quel ordre et avec quel instrument ; quelles entreprises algériennes sont les mieux placées pour chacun.

Filière pilote : pétrochimie → plasturgie (46 produits HS6). Pays de référence : Égypte. Données publiques : BACI 2022-2024, Growth Lab 2024, WITS 2023, Banque mondiale.

> **Données de démonstration.** Le DRC, l'investissement initial et les emplois n'ont pas de source publique. Des valeurs de démonstration existent pour tester ces critères ; elles sont désactivées par défaut et signalées par un bandeau quand on les active. Elles ne sont pas des données.

## Démarrage

```bash
pip install pandas networkx pyyaml jsonschema pytest pyarrow
npm install
```

Les fichiers bruts (non versionnés) vont dans `data/raw/` : BACI `BACI_HS12_V202601.zip` (CEPII) dans `data/raw/baci/`, Growth Lab `hs12_country_product_year_4.csv` dans `data/raw/growthlab/`. Les droits WITS et le taux de change sont téléchargés automatiquement. Le chargeur indique l'adresse de chaque fichier manquant.

```bash
python3 -m pipeline.run        # sources → data/out/*.json
python3 -m pipeline.report     # data/out → docs/etape1.md
npm run build                  # interface → dist/chaines-de-valeur-algerie.html
```

L'interface est une page autonome (données incluses) : ouvrir `dist/chaines-de-valeur-algerie.html`. Pour développer : `npm run serve`, puis `http://localhost:8765/web/`.

## Tests

```bash
python3 -m pytest pipeline/tests
npm test
node web/tests/e2e.mjs
```

## Structure

| Dossier | Contenu |
|---|---|
| `config/` | `projet.yaml` (cadrage, seuils, paramètres), `presets.yaml` (préréglages) |
| `criteria/` | une fiche YAML par critère |
| `data/manual/` | saisies à la main, sourcées : nœuds, liens, capacités, statuts, entreprises, sources, valeurs de démonstration |
| `data/out/` | JSON produits par le pipeline, lus par le moteur |
| `pipeline/` | Python : `sources/` (BACI, Growth Lab, WITS, Banque mondiale), `build/assemble.py`, `schemas/` (V1 et V2), `tests/` |
| `engine/` | JavaScript sans dépendance : score, contraintes, séquençage, instruments, scénarios, comparaison, Monte Carlo |
| `web/` | interface et test de bout en bout |
| `docs/` | plan, étape 1, décisions, note méthodologique, recette, captures |
| `prompts/` | les prompts d'exécution de chaque phase |

## Ajouter un critère

1. Écrire `criteria/<id>.yaml`.
2. Critère de type `donnee` : produire `node.criteria[<id>]` dans `pipeline/build/assemble.py`. Critère de type `calcule` : écrire `engine/criteria/<id>.js` qui exporte `{ compute(node, ctx) }`.
3. `python3 -m pipeline.run && npm run build`.

Le moteur et l'interface le prennent sans autre modification (vérifié par un test).

## Changer de filière

Remplacer `data/manual/nodes.csv`, `edges.csv`, `capacities.csv`, `status_manual.csv` et `firms.csv`, ajuster `config/projet.yaml`, relancer le pipeline. Le code ne dépend pas de la filière.

## Principes

- Aucune restriction d'un intrant n'est recommandée sans chiffrer l'impact sur ses utilisateurs algériens.
- Chaque maillon est évalué avec ses intrants.
- Les entreprises forment une liste d'éligibilité classée et justifiée, jamais une désignation.
- Aucune donnée inventée : chaque valeur porte sa qualité (réelle, estimée, démo, non disponible).
