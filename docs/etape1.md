# Étape 1 : filière Pétrochimie → plasturgie, Algérie

Généré le 2026-11-22 par `python -m pipeline.report`. Commerce : BACI 2022-2024 (moyenne annuelle, USD courants). Pays de référence : Égypte.

- 46 produits HS6, 58 liens intrant → produit, 13 capacités, 11 entreprises.
- Importations de la filière : 1,99 Md USD par an, soit 5,0 % des importations algériennes.
- Statuts : 23 manquant, 11 partiel, 7 absent, 5 couvert.

## 1. Graphe de la filière

```mermaid
flowchart LR
  subgraph S1["Matières premières"]
    N271121["Gaz naturel (état gazeux)<br/>271121 · couvert"]
    N271112["Propane liquéfié<br/>271112 · couvert"]
    N271000["Produits pétroliers raffinés (dont naphta)<br/>271000 · couvert"]
    N250100["Sel (chlorure de sodium)<br/>250100 · partiel"]
  end
  subgraph S2["Intermédiaires de base"]
    N290121["Éthylène<br/>290121 · manquant"]
    N290122["Propène (propylène)<br/>290122 · absent"]
    N290220["Benzène<br/>290220 · couvert"]
    N290243["p-Xylène<br/>290243 · absent"]
    N280110["Chlore<br/>280110 · absent"]
    N290511["Méthanol<br/>290511 · partiel"]
    N310210["Urée<br/>310210 · couvert"]
  end
  subgraph S3["Monomères et intermédiaires"]
    N290321["Chlorure de vinyle<br/>290321 · absent"]
    N290250["Styrène<br/>290250 · absent"]
    N290531["Éthylène glycol<br/>290531 · manquant"]
    N291736["Acide téréphtalique et ses sels<br/>291736 · absent"]
    N291211["Formaldéhyde (méthanal)<br/>291211 · partiel"]
  end
  subgraph S4["Polymères et additifs"]
    N390110["Polyéthylène basse densité (densité < 0.94)<br/>390110 · manquant"]
    N390120["Polyéthylène haute densité (densité ≥ 0.94)<br/>390120 · manquant"]
    N390210["Polypropylène<br/>390210 · manquant"]
    N390311["Polystyrène expansible<br/>390311 · manquant"]
    N390319["Polystyrène (autre)<br/>390319 · manquant"]
    N390410["Poly(chlorure de vinyle) non mélangé<br/>390410 · manquant"]
    N390760["Poly(éthylène téréphtalate) (PET)<br/>390760 · manquant"]
    N390910["Résines uréiques<br/>390910 · partiel"]
    N291732["Orthophtalates de dioctyle (plastifiant)<br/>291732 · manquant"]
    N381230["Stabilisants et antioxydants pour plastiques<br/>381230 · manquant"]
    N280300["Noir de carbone<br/>280300 · manquant"]
    N320611["Pigments à base de dioxyde de titane<br/>320611 · manquant"]
  end
  subgraph S5["Demi-produits"]
    N391721["Tubes rigides en polyéthylène<br/>391721 · partiel"]
    N391722["Tubes rigides en polypropylène<br/>391722 · manquant"]
    N391723["Tubes rigides en PVC<br/>391723 · partiel"]
    N392010["Films et feuilles en polyéthylène<br/>392010 · partiel"]
    N392020["Films et feuilles en polypropylène<br/>392020 · manquant"]
    N392043["Films et feuilles en PVC plastifié<br/>392043 · manquant"]
    N392062["Films et feuilles en PET<br/>392062 · manquant"]
    N392111["Plaques et feuilles alvéolaires en polystyrène<br/>392111 · absent"]
  end
  subgraph S6["Produits finis"]
    N391740["Accessoires de tuyauterie en plastique<br/>391740 · partiel"]
    N391810["Revêtements de sols et de murs en PVC<br/>391810 · manquant"]
    N392310["Boîtes, caisses et casiers en plastique<br/>392310 · manquant"]
    N392321["Sacs et sachets en polyéthylène<br/>392321 · partiel"]
    N392330["Bouteilles, flacons et bonbonnes en plastique<br/>392330 · partiel"]
    N392350["Bouchons, couvercles et capsules en plastique<br/>392350 · partiel"]
    N392410["Vaisselle et articles de table en plastique<br/>392410 · manquant"]
    N392510["Réservoirs et cuves en plastique (> 300 l)<br/>392510 · manquant"]
    N392520["Portes, fenêtres et cadres en plastique<br/>392520 · manquant"]
    N392690["Autres ouvrages en matières plastiques<br/>392690 · manquant"]
  end
  N271121 --> N290121
  N271000 -.-> N290121
  N271112 --> N290122
  N271000 -.-> N290122
  N271000 --> N290220
  N271000 --> N290243
  N250100 --> N280110
  N271121 --> N290511
  N271121 --> N310210
  N290121 --> N290250
  N290220 --> N290250
  N290121 --> N290531
  N290243 --> N291736
  N290511 --> N291211
  N290121 --> N390110
  N290121 --> N390120
  N290122 --> N390210
  N290250 --> N390311
  N290250 --> N390319
  N290321 --> N390410
  N291736 --> N390760
  N290531 --> N390760
  N291211 --> N390910
  N310210 --> N390910
  N390120 --> N391721
  N280300 -.-> N391721
  N390210 --> N391722
  N390410 --> N391723
  N381230 -.-> N391723
  N390110 --> N392010
  N390120 -.-> N392010
  N381230 -.-> N392010
  N390210 --> N392020
  N390410 --> N392043
  N291732 --> N392043
  N390760 --> N392062
  N390311 --> N392111
  N390410 --> N391740
  N390210 -.-> N391740
  N390410 --> N391810
  N291732 --> N391810
  N390210 --> N392310
  N390120 -.-> N392310
  N390110 --> N392321
  N390120 -.-> N392321
  N390760 --> N392330
  N390120 -.-> N392330
  N390120 --> N392350
  N390210 -.-> N392350
  N390210 --> N392410
  N390120 --> N392510
  N390410 --> N392520
  N320611 -.-> N392520
  N381230 -.-> N392520
  N390210 --> N392690
  N390120 -.-> N392690
  N290121 --> N290321
  N280110 --> N290321
```

Trait plein : intrant critique. Pointillé : intrant secondaire.

## 2. Statut des nœuds

Couvert : RCA ≥ 1. Partiel : production locale attestée par une source publique. Manquant : importé, sans production attestée. Absent : ni importé ni produit. « À vérifier » signale un statut que les sources ne tranchent pas.

| HS6 | Produit | Étape | Statut | RCA | RCA hors hydroc. | Importations (USD) | Exportations (USD) | Droit | Preuve |
|---|---|---|---|--:|--:|--:|--:|--:|---|
| 271121 | Gaz naturel (état gazeux) | 1 | couvert | 25,93 |  | 0 k | 15,29 Md | 5 % | RCA ≥ 1.   |
| 271112 | Propane liquéfié | 1 | couvert | 11,30 |  | 49,6 M | 1,75 Md | 15 % | RCA ≥ 1.   |
| 271000 | Produits pétroliers raffinés (dont naphta) | 1 | couvert | 3,74 |  | 162,2 M | 8,65 Md | 0 % | RCA ≥ 1.   |
| 250100 | Sel (chlorure de sodium) | 1 | partiel (à vérifier) | 0,11 | 1,05 | 1,2 M | 1,2 M | 15 % | exportations observées, sans autre source.   |
| 290121 | Éthylène | 2 | manquant (à vérifier) | 0,00 | 0,00 | 23,6 M | 0 k | 5 % | production locale incertaine : sources contradictoires. Ancienne unité de Skikda (120 000 t/an) jugée non compétitive en 2013 ; étude d'un nouveau vapocraqueur [S2](https://www.mees.com/2013/12/6/refining-petrochemicals/sonatrach-to-replace-skikda-plastics-complex/9154cc50-6df7-11e7-ac98-d3b564145f5c) [S13](https://www.zawya.com/en/projects/bri/chinese-firm-to-prepare-study-for-algeria-petrochem-project-cjt0dj17) |
| 290122 | Propène (propylène) | 2 | absent | 0,00 | 0,00 | 0 k | 0 k | 15 % | pas de production locale selon les sources citées. Projet STEP Arzew (déshydrogénation du propane) ; mise en service non confirmée [S3](https://sonatrach.com/actualites/oran-lusine-de-production-de-polypropylene-darzew-entrera-en-production-en-2025) |
| 290220 | Benzène | 2 | couvert | 1,06 | 8,63 | 781 k | 27,1 M | 15 % | RCA ≥ 1.   |
| 290243 | p-Xylène | 2 | absent | 0,00 | 0,00 | 1 k | 0 k | 15 % | ni importé ni produit.   |
| 280110 | Chlore | 2 | absent | 0,09 | 0,78 | 232 k | 75 k | 15 % | ni importé ni produit.   |
| 290511 | Méthanol | 2 | partiel | 0,90 | 7,97 | 234 k | 26,4 M | 15 % | production locale attestée par une source publique. Complexe CP1Z d'Arzew ; exportations observées dans BACI [S1](https://sonatrach.com/refining-petrochemicals/) |
| 310210 | Urée | 2 | couvert | 22,48 | 195,92 | 884 k | 1,56 Md | 15 % | RCA ≥ 1.   |
| 290321 | Chlorure de vinyle | 3 | absent | 0,00 | 0,00 | 1 k | 0 k | 15 % | ni importé ni produit.   |
| 290250 | Styrène | 3 | absent | 0,00 | 0,00 | 811 k | 0 k | 15 % | ni importé ni produit.   |
| 290531 | Éthylène glycol | 3 | manquant | 0,00 | 0,00 | 7,0 M | 12 k | 15 % | importations seules.   |
| 291736 | Acide téréphtalique et ses sels | 3 | absent | 0,00 | 0,00 | 3 k | 0 k | 15 % | ni importé ni produit.   |
| 291211 | Formaldéhyde (méthanal) | 3 | partiel | 0,00 | 0,00 | 16 k | 0 k | 15 % | production locale attestée par une source publique. Formol produit au CP1Z ; projet Souakri annoncé à Mostaganem (S11) [S1](https://sonatrach.com/refining-petrochemicals/) |
| 390110 | Polyéthylène basse densité (densité < 0.94) | 4 | manquant | 0,00 | 0,00 | 199,4 M | 12 k | 5 % | pas de production locale selon les sources citées. Déclaration ministérielle : pas de production nationale de résines [S4](https://maghrebemergent.news/fr/matiere-premiere-plastique-rezig-importation-pme/) |
| 390120 | Polyéthylène haute densité (densité ≥ 0.94) | 4 | manquant (à vérifier) | 0,01 | 0,09 | 291,2 M | 610 k | 5 % | production locale incertaine : sources contradictoires. CP2K Skikda (130 000 t/an) listé par Sonatrach ; fonctionnement non confirmé ; le ministre déclare l'absence de production nationale de résines [S1](https://sonatrach.com/refining-petrochemicals/) [S2](https://www.mees.com/2013/12/6/refining-petrochemicals/sonatrach-to-replace-skikda-plastics-complex/9154cc50-6df7-11e7-ac98-d3b564145f5c) [S4](https://maghrebemergent.news/fr/matiere-premiere-plastique-rezig-importation-pme/) |
| 390210 | Polypropylène | 4 | manquant | 0,01 | 0,10 | 208,5 M | 855 k | 5 % | pas de production locale selon les sources citées. Projet STEP Arzew (550 000 t/an) ; mise en service non confirmée [S3](https://sonatrach.com/actualites/oran-lusine-de-production-de-polypropylene-darzew-entrera-en-production-en-2025) |
| 390311 | Polystyrène expansible | 4 | manquant | 0,00 | 0,00 | 28,8 M | 0 k | 5 % | importations seules.   |
| 390319 | Polystyrène (autre) | 4 | manquant | 0,00 | 0,01 | 27,8 M | 12 k | 5 % | importations seules.   |
| 390410 | Poly(chlorure de vinyle) non mélangé | 4 | manquant | 0,00 | 0,00 | 139,7 M | 7 k | 5 % | pas de production locale selon les sources citées. Déclaration ministérielle : pas de production nationale de résines [S4](https://maghrebemergent.news/fr/matiere-premiere-plastique-rezig-importation-pme/) |
| 390760 | Poly(éthylène téréphtalate) (PET) | 4 | manquant (à vérifier) | 0,36 | 3,18 | 327,6 M | 15,0 M | 5 % | production locale incertaine : sources contradictoires. Exportations observées dans BACI (15 M USD) mais aucune production de résine confirmée ; possible confusion avec des préformes ou du PET recyclé [S4](https://maghrebemergent.news/fr/matiere-premiere-plastique-rezig-importation-pme/) [S7](https://www.algerie360.com/specialisee-dans-la-fabrication-de-preformes-et-de-bouchons-en-polyethylenelentreprise-francaise-sgt-ouvre-une-deuxieme-usine-en-algerie/) |
| 390910 | Résines uréiques | 4 | partiel | 0,00 | 0,00 | 18,8 M | 0 k | 5 % | production locale attestée par une source publique. Résines produites au CP1Z ; volumes non publiés [S1](https://sonatrach.com/refining-petrochemicals/) |
| 291732 | Orthophtalates de dioctyle (plastifiant) | 4 | manquant · hors filière | 0,00 | 0,00 | 14,4 M | 0 k | 5 % | importations seules.   |
| 381230 | Stabilisants et antioxydants pour plastiques | 4 | manquant · hors filière | 0,00 | 0,00 | 16,7 M | 2 k | 15 % | importations seules.   |
| 280300 | Noir de carbone | 4 | manquant · hors filière | 0,00 | 0,00 | 3,0 M | 0 k | 15 % | importations seules.   |
| 320611 | Pigments à base de dioxyde de titane | 4 | manquant · hors filière | 0,00 | 0,01 | 34,4 M | 20 k | 5 % | importations seules.   |
| 391721 | Tubes rigides en polyéthylène | 5 | partiel | 0,19 | 1,75 | 16,9 M | 1,2 M | 15 % | production locale attestée par une source publique. Chiali Tubes ; Setif Pipe ; Cite Tubes [S5](https://algerie-eco.com/2024/08/22/sidi-bel-abbes-exportation-de-tubes-de-polyethylene-et-de-rond-a-beton-vers-la-mauritanie/) [S6](https://www.novojob.com/entreprise/spa-chiali-tube/presentation) [S12](https://issuu.com/maghrebex/docs/industrie-algerie-2/88) |
| 391722 | Tubes rigides en polypropylène | 5 | manquant (à vérifier) | 0,00 | 0,01 | 3,3 M | 3 k | 15 % | aucune source trouvée ; production locale plausible (transformation).   |
| 391723 | Tubes rigides en PVC | 5 | partiel | 0,02 | 0,19 | 4,8 M | 96 k | 15 % | production locale attestée par une source publique. Chiali Tubes ; Setif Pipe ; Cite Tubes [S6](https://www.novojob.com/entreprise/spa-chiali-tube/presentation) [S12](https://issuu.com/maghrebex/docs/industrie-algerie-2/88) |
| 392010 | Films et feuilles en polyéthylène | 5 | partiel | 0,06 | 0,58 | 53,6 M | 2,8 M | 13 % | production locale attestée par une source publique. Sofiplast ; Agro-Film ; Pack Flow [S9](https://www.macplas.it/en/technology/extrusion/encore-colines-algeria) [S10](https://www.djazagro.com/en/news-trends/News/Agro-film) [S15](https://emploitic.com/entreprises/sarl-pack-flow/offres-d-emploi/services/operateur-sur-machine-ycwqa) |
| 392020 | Films et feuilles en polypropylène | 5 | manquant (à vérifier) | 0,00 | 0,01 | 88,0 M | 58 k | 15 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392043 | Films et feuilles en PVC plastifié | 5 | manquant (à vérifier) | 0,00 | 0,02 | 16,6 M | 15 k | 15 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392062 | Films et feuilles en PET | 5 | manquant (à vérifier) | 0,00 | 0,03 | 16,0 M | 64 k | 15 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392111 | Plaques et feuilles alvéolaires en polystyrène | 5 | absent | 0,00 | 0,01 | 660 k | 4 k | 15 % | ni importé ni produit.   |
| 391740 | Accessoires de tuyauterie en plastique | 6 | partiel | 0,01 | 0,13 | 28,0 M | 290 k | 15 % | production locale attestée par une source publique. Setif Pipe (accessoires) [S12](https://issuu.com/maghrebex/docs/industrie-algerie-2/88) |
| 391810 | Revêtements de sols et de murs en PVC | 6 | manquant (à vérifier) | 0,00 | 0,01 | 11,6 M | 41 k | 15 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392310 | Boîtes, caisses et casiers en plastique | 6 | manquant (à vérifier) | 0,02 | 0,20 | 6,6 M | 698 k | 30 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392321 | Sacs et sachets en polyéthylène | 6 | partiel | 0,00 | 0,02 | 3,9 M | 95 k | 30 % | production locale attestée par une source publique. Agro-Film (sacs) [S10](https://www.djazagro.com/en/news-trends/News/Agro-film) |
| 392330 | Bouteilles, flacons et bonbonnes en plastique | 6 | partiel | 0,13 | 1,14 | 26,8 M | 3,6 M | 30 % | production locale attestée par une source publique. SGT Algérie ; Général Plast (préformes et bouteilles) [S7](https://www.algerie360.com/specialisee-dans-la-fabrication-de-preformes-et-de-bouchons-en-polyethylenelentreprise-francaise-sgt-ouvre-une-deuxieme-usine-en-algerie/) [S8](https://www.univ-bejaia.dz/jspui/bitstream/123456789/27001/1/000189.pdf) |
| 392350 | Bouchons, couvercles et capsules en plastique | 6 | partiel | 0,04 | 0,34 | 48,2 M | 1,0 M | 23 % | production locale attestée par une source publique. SGT Algérie (bouchons) [S7](https://www.algerie360.com/specialisee-dans-la-fabrication-de-preformes-et-de-bouchons-en-polyethylenelentreprise-francaise-sgt-ouvre-une-deuxieme-usine-en-algerie/) |
| 392410 | Vaisselle et articles de table en plastique | 6 | manquant (à vérifier) | 0,00 | 0,03 | 11,8 M | 124 k | 30 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392510 | Réservoirs et cuves en plastique (> 300 l) | 6 | manquant (à vérifier) | 0,08 | 0,75 | 1,4 M | 225 k | 30 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392520 | Portes, fenêtres et cadres en plastique | 6 | manquant (à vérifier) | 0,00 | 0,01 | 2,0 M | 16 k | 30 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392690 | Autres ouvrages en matières plastiques | 6 | manquant (à vérifier) | 0,01 | 0,05 | 96,8 M | 993 k | 23 % | aucune source trouvée ; production locale plausible (transformation).   |

## 3. Liens intrant → produit

| Intrant | Produit | Type | Justification |
|---|---|---|---|
| Gaz naturel (état gazeux) | Éthylène | critique | Vapocraquage de l'éthane extrait du gaz naturel |
| Produits pétroliers raffinés (dont naphta) | Éthylène | secondaire | Voie alternative : vapocraquage du naphta |
| Propane liquéfié | Propène (propylène) | critique | Déshydrogénation du propane |
| Produits pétroliers raffinés (dont naphta) | Propène (propylène) | secondaire | Voie alternative : coproduit du vapocraquage et du craquage catalytique |
| Produits pétroliers raffinés (dont naphta) | Benzène | critique | Reformage catalytique puis extraction des aromatiques |
| Produits pétroliers raffinés (dont naphta) | p-Xylène | critique | Reformage catalytique puis séparation des xylènes |
| Sel (chlorure de sodium) | Chlore | critique | Électrolyse de la saumure (chlore-soude) |
| Gaz naturel (état gazeux) | Méthanol | critique | Reformage du gaz en gaz de synthèse puis synthèse du méthanol |
| Gaz naturel (état gazeux) | Urée | critique | Gaz vers ammoniac puis urée |
| Éthylène | Styrène | critique | Alkylation du benzène par l'éthylène puis déshydrogénation |
| Benzène | Styrène | critique | Benzène de l'éthylbenzène |
| Éthylène | Éthylène glycol | critique | Oxydation en oxyde d'éthylène puis hydratation |
| p-Xylène | Acide téréphtalique et ses sels | critique | Oxydation du p-xylène |
| Méthanol | Formaldéhyde (méthanal) | critique | Oxydation catalytique du méthanol |
| Éthylène | Polyéthylène basse densité (densité < 0.94) | critique | Polymérisation haute pression de l'éthylène |
| Éthylène | Polyéthylène haute densité (densité ≥ 0.94) | critique | Polymérisation basse pression de l'éthylène |
| Propène (propylène) | Polypropylène | critique | Polymérisation du propène |
| Styrène | Polystyrène expansible | critique | Polymérisation en suspension du styrène avec agent d'expansion |
| Styrène | Polystyrène (autre) | critique | Polymérisation du styrène |
| Chlorure de vinyle | Poly(chlorure de vinyle) non mélangé | critique | Polymérisation du chlorure de vinyle |
| Acide téréphtalique et ses sels | Poly(éthylène téréphtalate) (PET) | critique | Polycondensation de l'acide téréphtalique |
| Éthylène glycol | Poly(éthylène téréphtalate) (PET) | critique | Diol de la polycondensation |
| Formaldéhyde (méthanal) | Résines uréiques | critique | Condensation urée-formaldéhyde |
| Urée | Résines uréiques | critique | Urée de la condensation |
| Polyéthylène haute densité (densité ≥ 0.94) | Tubes rigides en polyéthylène | critique | Extrusion de tubes ; le PEHD est la résine de base |
| Noir de carbone | Tubes rigides en polyéthylène | secondaire | Noir de carbone pour la tenue aux ultraviolets |
| Polypropylène | Tubes rigides en polypropylène | critique | Extrusion de tubes |
| Poly(chlorure de vinyle) non mélangé | Tubes rigides en PVC | critique | Extrusion de tubes |
| Stabilisants et antioxydants pour plastiques | Tubes rigides en PVC | secondaire | Stabilisants thermiques du PVC |
| Polyéthylène basse densité (densité < 0.94) | Films et feuilles en polyéthylène | critique | Extrusion-soufflage de films ; le PEBD est la résine de base |
| Polyéthylène haute densité (densité ≥ 0.94) | Films et feuilles en polyéthylène | secondaire | Résine complémentaire des films |
| Stabilisants et antioxydants pour plastiques | Films et feuilles en polyéthylène | secondaire | Antioxydants et stabilisants |
| Polypropylène | Films et feuilles en polypropylène | critique | Extrusion et étirage de films |
| Poly(chlorure de vinyle) non mélangé | Films et feuilles en PVC plastifié | critique | Calandrage ou extrusion |
| Orthophtalates de dioctyle (plastifiant) | Films et feuilles en PVC plastifié | critique | Le PVC souple exige un plastifiant (au moins 6 % dans la définition du code) |
| Poly(éthylène téréphtalate) (PET) | Films et feuilles en PET | critique | Extrusion et bi-étirage |
| Polystyrène expansible | Plaques et feuilles alvéolaires en polystyrène | critique | Moulage du polystyrène expansible |
| Poly(chlorure de vinyle) non mélangé | Accessoires de tuyauterie en plastique | critique | Injection de raccords |
| Polypropylène | Accessoires de tuyauterie en plastique | secondaire | Raccords en polypropylène |
| Poly(chlorure de vinyle) non mélangé | Revêtements de sols et de murs en PVC | critique | Enduction ou calandrage |
| Orthophtalates de dioctyle (plastifiant) | Revêtements de sols et de murs en PVC | critique | Plastifiant des revêtements souples |
| Polypropylène | Boîtes, caisses et casiers en plastique | critique | Injection |
| Polyéthylène haute densité (densité ≥ 0.94) | Boîtes, caisses et casiers en plastique | secondaire | Injection de caisses en PEHD |
| Polyéthylène basse densité (densité < 0.94) | Sacs et sachets en polyéthylène | critique | Extrusion-soufflage de gaine puis soudure |
| Polyéthylène haute densité (densité ≥ 0.94) | Sacs et sachets en polyéthylène | secondaire | Sacs en PEHD |
| Poly(éthylène téréphtalate) (PET) | Bouteilles, flacons et bonbonnes en plastique | critique | Injection-soufflage de préformes |
| Polyéthylène haute densité (densité ≥ 0.94) | Bouteilles, flacons et bonbonnes en plastique | secondaire | Extrusion-soufflage de flacons en PEHD |
| Polyéthylène haute densité (densité ≥ 0.94) | Bouchons, couvercles et capsules en plastique | critique | Injection ou compression de bouchons |
| Polypropylène | Bouchons, couvercles et capsules en plastique | secondaire | Bouchons en polypropylène |
| Polypropylène | Vaisselle et articles de table en plastique | critique | Injection |
| Polyéthylène haute densité (densité ≥ 0.94) | Réservoirs et cuves en plastique (> 300 l) | critique | Rotomoulage ou extrusion-soufflage |
| Poly(chlorure de vinyle) non mélangé | Portes, fenêtres et cadres en plastique | critique | Extrusion de profilés |
| Pigments à base de dioxyde de titane | Portes, fenêtres et cadres en plastique | secondaire | Pigment blanc des profilés |
| Stabilisants et antioxydants pour plastiques | Portes, fenêtres et cadres en plastique | secondaire | Stabilisants thermiques |
| Polypropylène | Autres ouvrages en matières plastiques | critique | Injection ; code hétérogène donc lien indicatif |
| Polyéthylène haute densité (densité ≥ 0.94) | Autres ouvrages en matières plastiques | secondaire | Injection ; code hétérogène donc lien indicatif |
| Éthylène | Chlorure de vinyle | critique | Chloration de l'éthylène en dichlorure d'éthylène puis craquage (intermédiaire non isolé ici) |
| Chlore | Chlorure de vinyle | critique | Chlore de la chloration de l'éthylène |

Sources des liens : PlasticsEurope, Eco-profiles of the European plastics industry ; Ullmann's Encyclopedia of Industrial Chemistry, article Plastics, Processing (procédés de transformation); Weissermel K., Arpe H.-J., Industrial Organic Chemistry, 4e éd., Wiley-VCH, 2003 (procédés de la pétrochimie de base). Ces ouvrages de référence n'ont pas été consultés en ligne dans cette session : les liens sont à faire relire par un ingénieur procédés.

## 4. Capacités non marchandes

| Capacité | Type | État | Requise par | Preuve |
|---|---|---|---|---|
| Gaz, éthane et propane disponibles comme charge | ressource | disponible | 4 produits | Exportations de gaz naturel et de propane observées dans BACI [BACI](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37) |
| Vapocraqueur en service | infrastructure | partielle | 1 produits | Ancienne unité de Skikda jugée non compétitive ; nouveau vapocraqueur à l'étude [S2](https://www.mees.com/2013/12/6/refining-petrochemicals/sonatrach-to-replace-skikda-plastics-complex/9154cc50-6df7-11e7-ac98-d3b564145f5c) [S13](https://www.zawya.com/en/projects/bri/chinese-firm-to-prepare-study-for-algeria-petrochem-project-cjt0dj17) |
| Unité de déshydrogénation du propane | infrastructure | manquante | 1 produits | Projet STEP Arzew ; mise en service non confirmée [S3](https://sonatrach.com/actualites/oran-lusine-de-production-de-polypropylene-darzew-entrera-en-production-en-2025) |
| Reformage et extraction des aromatiques | infrastructure | partielle | 2 produits | Benzène exporté ; aucun flux de p-xylène [BACI](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37) |
| Électrolyse chlore-soude | infrastructure | inconnue | 1 produits | Aucune source publique trouvée dans cette session  |
| Électricité industrielle disponible | infrastructure | disponible | 6 produits | Exportations d'électricité observées dans BACI (code 271600) [BACI](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37) |
| Zones pétrochimiques portuaires avec utilités (Arzew ; Skikda) | infrastructure | disponible | 13 produits | Complexes existants listés par Sonatrach [S1](https://sonatrach.com/refining-petrochemicals/) |
| Ingénieurs et opérateurs de procédés pétrochimiques | competence | disponible | 8 produits | Complexes en exploitation (CP1Z) [S1](https://sonatrach.com/refining-petrochemicals/) |
| Licences et maîtrise des procédés de polymérisation | competence | partielle | 7 produits | PEHD (CP2K) et projet de polypropylène ; rien pour les autres résines [S1](https://sonatrach.com/refining-petrochemicals/) [S3](https://sonatrach.com/actualites/oran-lusine-de-production-de-polypropylene-darzew-entrera-en-production-en-2025) |
| Parc d'extrudeuses et de presses à injecter | infrastructure | disponible | 18 produits | Tissu de transformateurs existant ; machines importées [S14](https://www.teamfrance-export.fr/fiche-marche/industrie/industries-du-futur-materiaux-et-process/DZ) [S12](https://issuu.com/maghrebex/docs/industrie-algerie-2/88) |
| Conception et maintenance de moules et d'outillages | competence | inconnue | 6 produits | Aucune source publique trouvée dans cette session  |
| Conformité au contact alimentaire et laboratoires d'essai | norme | inconnue | 7 produits | Aucune source publique trouvée dans cette session  |
| Certification des tubes pour l'eau potable et le gaz | norme | inconnue | 4 produits | Aucune source publique trouvée dans cette session  |

## 5. Fiches des critères

### Capacités disponibles (`f_capacites`)

- **Famille** : Faisabilité. **Type** : calculé. **Sens** : plus haut = plus favorable. **Poids par défaut** : 3. **Normalisation** : direct.
- **Définition** : Part des prérequis non marchands du produit (compétences, normes, infrastructures, ressources) qui sont en place.
- **Formule** : 100 × moyenne des états, avec disponible = 1, partielle = 0,5, manquante = 0, inconnue = 0. 100 si aucune capacité n'est requise.
- **Source** : data/manual/capacities.csv (sources publiques citées par ligne), 2026.
- **Couverture** : calculé par le moteur à partir du graphe et des données ci-dessus.
- **Limites** : Liste de capacités établie à dire d'expert, non exhaustive. Une capacité d'état inconnu compte comme absente : le critère pénalise donc ce qui n'est pas documenté. Quatre capacités sur treize sont d'état inconnu en V1.

### Intrants critiques disponibles (`f_intrants_critiques`)

- **Famille** : Faisabilité. **Type** : calculé. **Sens** : plus haut = plus favorable. **Poids par défaut** : 4. **Normalisation** : direct.
- **Définition** : Part des intrants critiques du produit qui sont disponibles localement : couverts aujourd'hui, ou lancés dans une vague antérieure de la feuille de route.
- **Formule** : 100 × (nombre d'intrants critiques disponibles) / (nombre d'intrants critiques). 100 si le produit n'a aucun intrant critique.
- **Source** : Graphe de la filière (data/manual/edges.csv) et statuts BACI, 2022-2024.
- **Couverture** : calculé par le moteur à partir du graphe et des données ci-dessus.
- **Limites** : Compte les intrants en nombre, sans les pondérer par leur poids dans le coût. Dépend du graphe saisi à la main. « Disponible » signifie RCA ≥ 1, pas « disponible en quantité et en qualité suffisantes pour l'aval ».

### Marché local face à l'échelle efficace (`f_marche_eme`)

- **Famille** : Faisabilité. **Type** : donnée. **Sens** : plus haut = plus favorable. **Poids par défaut** : 3. **Normalisation** : logminmax.
- **Définition** : Compare la taille du marché algérien à la taille qu'il faut pour produire à un coût compétitif. Un marché plus grand que l'échelle efficace peut absorber une usine ; un marché plus petit suppose d'exporter.
- **Formule** : importations algériennes du produit / médiane des exportations annuelles des pays qui l'exportent avec RCA ≥ 1 et au moins 10 M USD
- **Source** : BACI (CEPII) HS 2012, <https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37>, 2022-2024.
- **Couverture** : missing : 2, estimated : 40 (sur 42 nœuds).
- **Limites** : Valeur estimée. Le numérateur ignore la production locale déjà vendue sur le marché intérieur. Le dénominateur est une approximation grossière : les exportations d'un pays ne sont pas la capacité d'une usine. Une vraie échelle minimale efficace vient d'études d'ingénierie par procédé.

### Proximité des savoir-faire (`f_proximite`)

- **Famille** : Faisabilité. **Type** : donnée. **Sens** : plus haut = plus favorable. **Poids par défaut** : 3. **Normalisation** : minmax.
- **Définition** : Mesure à quel point le produit ressemble à ce que l'Algérie exporte déjà avec avantage comparatif. Plus la proximité est forte, plus les compétences nécessaires existent déjà.
- **Formule** : 1 − distance, où distance = part (pondérée par la proximité entre produits) des produits voisins que le pays n'exporte pas avec RCA ≥ 1
- **Source** : Growth Lab, Atlas of Economic Complexity, International Trade Data (HS 12), <https://doi.org/10.7910/DVN/YAVJDF>, 2024.
- **Couverture** : real : 42 (sur 42 nœuds).
- **Limites** : Publié au niveau HS4 : tous les HS6 d'une même position reçoivent la même valeur. Calculé sur les exportations : dominé par les hydrocarbures dans le cas algérien, et aveugle aux savoir-faire tournés vers le marché intérieur.

### Ressources naturelles (`f_ressources`)

- **Famille** : Faisabilité. **Type** : donnée. **Sens** : plus haut = plus favorable. **Poids par défaut** : 2. **Normalisation** : direct.
- **Définition** : Indique si la matière ou l'énergie qui fait l'essentiel du coût du produit est une ressource algérienne.
- **Formule** : 100 si le produit dérive directement d'une ressource nationale (gaz, propane, naphta, sel) ; 50 s'il en dérive par un intermédiaire ; 0 sinon
- **Source** : Jugement documenté par nœud (data/manual/nodes.csv, colonnes ressource et ressource_note), 2026.
- **Couverture** : estimated : 42 (sur 42 nœuds).
- **Limites** : Valeur estimée, à trois niveaux seulement. Ne dit rien du prix auquel la ressource est cédée à l'industrie, ni de son coût d'opportunité à l'exportation.

### Coût en ressources domestiques (DRC) (`c_drc`)

- **Famille** : Coût. **Type** : calculé. **Sens** : plus bas = plus favorable. **Poids par défaut** : 4. **Normalisation** : bornes.
- **Définition** : Combien de ressources nationales (travail, capital, énergie aux prix intérieurs) il faut dépenser pour économiser un dollar d'importation. En dessous de 1, produire localement coûte moins cher au pays qu'importer.
- **Formule** : DRC = (coût des facteurs domestiques en DZD / taux de change) / valeur ajoutée aux prix mondiaux en USD
- **Source** : Aucune source publique au niveau HS6 pour l'Algérie.
- **Couverture** : calculé par le moteur à partir du graphe et des données ci-dessus.
- **Limites** : Donnée manquante en V1 pour tous les nœuds. Le calcul est en place et réagit au taux de change choisi, mais il ne tourne que sur des valeurs de démonstration, désactivées par défaut. Un vrai DRC demande des comptes d'exploitation par procédé et des prix de référence.

### Investissement initial (`c_investissement`)

- **Famille** : Coût. **Type** : donnée. **Sens** : plus bas = plus favorable. **Poids par défaut** : 3. **Normalisation** : bornes.
- **Définition** : Ordre de grandeur du capital à engager pour une unité de taille efficace.
- **Formule** : classe de 1 (atelier de transformation) à 5 (complexe pétrochimique intégré)
- **Source** : Aucune source publique homogène par HS6.
- **Couverture** : missing : 42 (sur 42 nœuds).
- **Limites** : Donnée manquante en V1. Des classes de démonstration existent (data/manual/demo_values.csv), désactivées par défaut. À remplacer par les montants des projets déclarés à l'AAPI (V2) ou par des références d'ingénierie.

### Surcoût pour l'aval en cas de protection (`c_surcout_aval`)

- **Famille** : Coût. **Type** : calculé. **Sens** : plus bas = plus favorable. **Poids par défaut** : 3. **Normalisation** : logminmax.
- **Définition** : Ce que paieraient en plus, chaque année, les utilisateurs algériens du produit (industries en aval, puis consommateurs) si on le protégeait par un droit ou une restriction.
- **Formule** : surcoût = taux de protection hypothétique × importations annuelles du produit. Les utilisateurs en aval du graphe sont listés.
- **Source** : BACI (importations) ; WITS-TRAINS (droit appliqué actuel, pour information), <https://wits.worldbank.org>, 2022-2024 ; 2023.
- **Couverture** : calculé par le moteur à partir du graphe et des données ci-dessus.
- **Limites** : Borne haute de court terme : suppose que toute la demande importée paie le surcoût. Ce n'est pas un taux de protection effective : il faudrait les coefficients d'intrants de chaque utilisateur, absents en V1. La répartition du surcoût entre utilisateurs n'est pas calculable sans données de douane par entreprise (V2).

### Emplois (`v_emplois`)

- **Famille** : Valeur. **Type** : donnée. **Sens** : plus haut = plus favorable. **Poids par défaut** : 2. **Normalisation** : minmax.
- **Définition** : Nombre d'emplois directs créés par million de dollars de production.
- **Formule** : emplois par million USD de production, par branche
- **Source** : Aucune source chargée en V1 (ONUDI INDSTAT envisagée ; CNAS en V2).
- **Couverture** : missing : 42 (sur 42 nœuds).
- **Limites** : Donnée manquante en V1. Des valeurs de démonstration existent, désactivées par défaut.

### Effet d'entraînement (`v_entrainement`)

- **Famille** : Valeur. **Type** : calculé. **Sens** : plus haut = plus favorable. **Poids par défaut** : 3. **Normalisation** : logminmax.
- **Définition** : Valeur des importations que le produit aide à remplacer plus loin dans la chaîne : somme des importations de tous les produits situés en aval et pas encore disponibles localement.
- **Formule** : somme des importations des descendants du nœud dans le graphe, hors nœuds déjà disponibles
- **Source** : Graphe de la filière et BACI, 2022-2024.
- **Couverture** : calculé par le moteur à partir du graphe et des données ci-dessus.
- **Limites** : Limité aux produits de la filière : les débouchés hors plasturgie ne sont pas comptés. La centralité de distorsion de Liu (2019) n'est pas calculable en V1 : elle demande un tableau entrées-sorties national et des mesures de distorsion par secteur.

### Potentiel d'export ZLECAf (`v_export_zlecaf`)

- **Famille** : Valeur. **Type** : donnée. **Sens** : plus haut = plus favorable. **Poids par défaut** : 2. **Normalisation** : logminmax.
- **Définition** : Taille du marché africain pour ce produit : ce que les autres pays du continent importent chaque année.
- **Formule** : somme des importations du produit par les pays africains, hors Algérie
- **Source** : BACI (CEPII) HS 2012, <https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37>, 2022-2024.
- **Couverture** : real : 42 (sur 42 nœuds).
- **Limites** : Taille de marché brute : ni la distance, ni les coûts de transport, ni les concurrents déjà installés, ni les règles d'origine ne sont pris en compte.

### Importations évitées nettes (`v_imports_evites`)

- **Famille** : Valeur. **Type** : calculé. **Sens** : plus haut = plus favorable. **Poids par défaut** : 4. **Normalisation** : logminmax.
- **Définition** : Importations du produit que la production locale remplacerait, moins les importations d'intrants que cette production déclencherait tant que ses intrants critiques ne sont pas disponibles localement.
- **Formule** : importations × (1 − part des intrants dans la valeur × part des intrants critiques non disponibles)
- **Source** : BACI (CEPII) HS 2012 et graphe de la filière, <https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37>, 2022-2024.
- **Couverture** : calculé par le moteur à partir du graphe et des données ci-dessus.
- **Limites** : Valeur estimée : la part des intrants dans la valeur est une hypothèse unique (60 % par défaut, réglable), faute de coefficients techniques par produit. Suppose une substitution complète des importations.

### Gain d'opportunité (`v_opportunity_gain`)

- **Famille** : Valeur. **Type** : donnée. **Sens** : plus haut = plus favorable. **Poids par défaut** : 2. **Normalisation** : minmax.
- **Définition** : Mesure combien l'entrée dans ce produit rapprocherait l'Algérie d'autres produits complexes qu'elle ne fabrique pas encore.
- **Formule** : Complexity Outlook Gain du Growth Lab
- **Source** : Growth Lab, Atlas of Economic Complexity, International Trade Data (HS 12), <https://doi.org/10.7910/DVN/YAVJDF>, 2024.
- **Couverture** : real : 42 (sur 42 nœuds).
- **Limites** : Publié au niveau HS4. Très corrélé à la complexité sur une filière étroite : risque de double comptage si les deux critères ont un poids élevé.

### Complexité du produit (PCI) (`v_pci`)

- **Famille** : Valeur. **Type** : donnée. **Sens** : plus haut = plus favorable. **Poids par défaut** : 3. **Normalisation** : minmax.
- **Définition** : Niveau de savoir-faire que suppose le produit, déduit des pays qui l'exportent : un produit complexe est exporté par peu de pays, eux-mêmes diversifiés.
- **Formule** : Product Complexity Index du Growth Lab (méthode des réflexions)
- **Source** : Growth Lab, Atlas of Economic Complexity, International Trade Data (HS 12), <https://doi.org/10.7910/DVN/YAVJDF>, 2024.
- **Couverture** : real : 42 (sur 42 nœuds).
- **Limites** : Publié au niveau HS4. La complexité mesure qui exporte, pas la difficulté technique réelle : les produits liés aux hydrocarbures ressortent peu complexes parce que des pays peu diversifiés les exportent.

## 6. Avertissements

- Réseau produit-produit publié non trouvé : le graphe est entièrement saisi à la main.
- Distance, PCI et gain d'opportunité sont publiés au niveau HS4.
- DRC, investissement et emplois : aucune source publique ; valeurs de démonstration désactivées par défaut.
- Taux de change parallèle : à saisir par l'utilisateur.
