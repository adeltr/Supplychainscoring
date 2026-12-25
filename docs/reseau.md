# Réseau intrant → produit : sources examinées et méthode

## 1. Les réseaux publiés ne sont pas diffusés

| Réseau | Niveau | Données de base | Diffusion |
|---|---|---|---|
| O'Clery, Radcliffe-Brown, Spencer et Tarling-Hunter (2025), arXiv:2508.12315 | HS4, 1 228 produits | transactions transfrontalières d'entreprises (programme britannique GSCIP), sous licence | non : « not available to external researchers » |
| Fessina, Tacchella et Zaccaria (2025), arXiv:2505.01133 | produits | importations et exportations des entreprises italiennes (ISTAT) | non : données confidentielles |
| Karbevska et Hidalgo (2025), EPJ Data Science 14:21 | HS4 et HS6 | commerce de 269 régions (OEC, données infranationales) | non : l'annexe décrit la méthode, sans jeu de données |

Vérifié en lisant les articles et leurs annexes (novembre 2026).

## 2. Méthode retenue : trois couches de données publiques

**Couche 1. Technologie : quelles branches fournissent quelle branche.**
Tableaux entrées-sorties détaillés des États-Unis, 2017, 402 produits (BEA, domaine public, `AllTablesIO.zip`). Le coefficient technique a[C, I] est la valeur du produit C consommée par la branche I, rapportée à la production de I. Chaque HS6 est rattaché à une branche BEA par la table HS → NAICS du Census (2016, HS 2012), puis par la correspondance NAICS → BEA publiée avec les tableaux. Un lien est retenu si a ≥ 1 %. Il est **critique** si a ≥ 5 %, **secondaire** sinon.

**Couche 2. Choix du HS6 à l'intérieur de la branche fournisseuse.**
Une branche BEA regroupe plusieurs dizaines de HS6 : « produits pétrochimiques » contient l'éthylène, le propène et le benzène. Pour chaque branche fournisseuse, on garde les trois HS6 de meilleur score :

score = √(part dans le commerce mondial de la branche) × (1 + 10 × similarité des intitulés)

La similarité est un cosinus TF-IDF entre les intitulés anglais (BACI) du produit et de l'intrant. Les intitulés nomment souvent la matière : « tubes rigides en polymères de l'éthylène » rapproche les tubes du polyéthylène. La part du lien dans la valeur du produit est a[C, I], répartie entre les HS6 retenus.

**Couche 3. Orientation et suppression des cycles.**
- *Dans une même branche* (laminé à chaud → laminé à froid), l'intrant doit être moins cher à la tonne que le produit (prix mondiaux BACI 2015-2024) et avoir un intitulé proche.
- *Entre branches*, les liens sont classés par l'indice d'éloignement de la demande finale (Antràs, Chor, Fally et Hillberry, 2012), calculé sur la même table BEA. Un lien contraire à cet ordre n'est gardé que s'il ne ferme pas de cycle. On ne coupe pas tous les liens « à rebours », parce que l'indice place l'extraction de gaz en aval de la pétrochimie : une partie du gaz est consommée par les ménages.
- *Étape d'un produit* : longueur du plus long chemin depuis un produit sans intrant.

**Filtre des intrants.** Seuls les biens intermédiaires au sens de la classification BEC de l'ONU peuvent être des intrants : produits primaires et transformés destinés à l'industrie, fournitures industrielles, carburants, pièces de biens d'équipement et de matériel de transport (BEC 111, 121, 21, 22, 31, 322, 42, 53). Cela écarte les biens de consommation et d'équipement (whisky, tabac manufacturé, voitures), qui sortaient sinon comme intrants.

**Élagage.** Chaque produit garde au plus 3 intrants critiques et 2 secondaires, les plus lourds dans sa valeur, et au plus un lien interne à sa branche. Sans élagage, les graphes avaient 6 à 9 intrants par produit et jusqu'à 28 étapes.

**Composition d'une filière.**
- *Cœur* : les HS6 des positions listées dans `config/filieres.yaml` que l'Algérie importe pour au moins 3 M USD par an.
- *Intrants ajoutés* : les intrants directs du cœur, puis les intrants critiques de ces intrants.
- *Plafond* : 40 intrants par filière, classés par importations algériennes.
- *Statut des intrants ajoutés* : ils sont « hors filière », c'est-à-dire importés, comme les catalyseurs dans la plasturgie. La feuille de route d'une filière porte sur son cœur. Avec la contrainte « intrants hors filière : restent importés » (par défaut), ils ne bloquent pas le lancement ; le score pénalise toujours la dépendance aux importations.

## 3. Validation sur la plasturgie

La plasturgie a un graphe saisi à la main et sourcé (58 liens critiques). Le réseau automatique, construit pour les mêmes produits, est comparé à ce graphe :

| Réglage | Liens automatiques | Liens critiques manuels retrouvés | Liens automatiques présents dans le graphe manuel |
|---|--:|--:|--:|
| commerce mondial seul, 3 par branche | 298 | 48 % | 12 % |
| + similarité des intitulés, 2 par branche | 198 | 43 % | 17 % |
| **+ similarité des intitulés, 3 par branche (retenu)** | 281 | **62 %** | 16 % |
| idem, après suppression des cycles | 269 | 60 % | 17 % |
| **idem, après filtre BEC et élagage (en service)** | 169 | **52 %** | **23 %** |

**Lecture.**
- L'élagage échange un peu de rappel (60 % → 52 %) contre des graphes lisibles et une meilleure précision.
- Le rappel est la mesure utile : il dit combien de liens qu'un expert jugerait critiques le réseau retrouve.
- La « précision » de 17 % sous-estime la qualité réelle. Le graphe manuel n'est pas exhaustif, et beaucoup de liens automatiques en plus sont plausibles (l'éthylène et le propène entrent dans de nombreux produits chimiques). D'autres sont des faux positifs (sel → noir de carbone).
- Les liens manqués sont surtout des cas où l'intitulé du produit ne nomme pas sa matière (« caisses en plastique » ne dit pas « polypropylène »).

Le signal commercial essayé en plus (les pays exportateurs d'un produit importent-ils davantage l'intrant ?) n'apportait rien : rappel de 34 %, contre 48 % pour le poids commercial seul.

## 4. Filières couvertes

Vingt-deux filières automatiques (`config/filieres.yaml`), plus la plasturgie saisie à la main : 1 182 produits, 34,5 milliards de dollars d'importations par an, 86 % du total algérien. Les machines ont un seuil de cœur relevé à 10 M USD et excluent les positions traitées dans d'autres filières (moteurs, électroménager, ordinateurs, transmissions).

## 5. Limites

- **Technologie américaine de 2017.** Les recettes de production algériennes peuvent différer (par exemple, sidérurgie par réduction directe au gaz plutôt que hauts fourneaux).
- **Granularité de la BEA.** 402 produits : à l'intérieur d'une branche, le choix du HS6 reste un pari, corrigé seulement en partie par les intitulés.
- **Plafond des intrants.** Il coupe la profondeur des chaînes longues.
- **Statuts automatiques.** Hors plasturgie, les statuts sont calculés (RCA, importations), sans recherche de sources sur la production locale.
- **À faire relire.** Chaque réseau automatique est un premier jet, à faire relire par des experts de la filière. Les corrections se saisissent comme pour la plasturgie, dans `data/manual/`.

## Références

- Antràs P., Chor D., Fally T., Hillberry R. (2012), « Measuring the Upstreamness of Production and Trade Flows », *American Economic Review*, 102(3).
- BEA, Input-Output Accounts, Detailed Use Table 2017, before redefinitions, producers' prices.
- US Census Bureau, Import concordance HS → NAICS, 2016.
- Division de statistique de l'ONU, correspondances HS 2012 → CPC 2.1 → CITI rév. 4.
- Eurostat, Comext, nomenclature combinée (intitulés français).
