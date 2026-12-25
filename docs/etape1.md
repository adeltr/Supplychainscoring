# Étape 1 : filière Pétrochimie → plasturgie, Algérie

Généré le 2026-12-25 par `python -m pipeline.report`. Commerce : BACI 2022-2024 (moyenne annuelle, USD courants). Pays de référence : Égypte.

- 60 produits HS6, 80 liens intrant → produit, 13 capacités, 13 entreprises.
- Importations de la filière : 2,25 Md USD par an.
- Statuts : 5 couvert, 13 partiel, 35 manquant, 7 absent.

## 1. Graphe de la filière

```mermaid
flowchart LR
  subgraph S1["Matières premières"]
    N250100["Sel (chlorure de sodium)<br/>250100 · partiel"]
    N271000["Produits pétroliers raffinés (dont naphta)<br/>271000 · couvert"]
    N271112["Propane liquéfié<br/>271112 · couvert"]
    N271121["Gaz naturel (état gazeux)<br/>271121 · couvert"]
  end
  subgraph S2["Intermédiaires de base"]
    N280110["Chlore<br/>280110 · absent"]
    N290121["Éthylène<br/>290121 · manquant"]
    N290122["Propène (propylène)<br/>290122 · absent"]
    N290220["Benzène<br/>290220 · couvert"]
    N290243["p-Xylène<br/>290243 · absent"]
    N290511["Méthanol<br/>290511 · partiel"]
    N310210["Urée<br/>310210 · couvert"]
  end
  subgraph S3["Monomères et intermédiaires"]
    N290250["Styrène<br/>290250 · absent"]
    N290321["Chlorure de vinyle<br/>290321 · absent"]
    N290531["Éthylène glycol<br/>290531 · manquant"]
    N291211["Formaldéhyde (méthanal)<br/>291211 · partiel"]
    N291736["Acide téréphtalique et ses sels<br/>291736 · absent"]
    N381519["Catalyseurs supportés (dont catalyseurs de polymérisation)<br/>381519 · manquant"]
  end
  subgraph S4["Polymères et additifs"]
    N280300["Noir de carbone<br/>280300 · manquant"]
    N291732["Orthophtalates de dioctyle (plastifiant)<br/>291732 · manquant"]
    N320611["Pigments à base de dioxyde de titane<br/>320611 · manquant"]
    N381230["Stabilisants et antioxydants pour plastiques<br/>381230 · manquant"]
    N390110["Polyéthylène de densité < 0.94 (PEBD et PEBD linéaire)<br/>390110 · manquant"]
    N390120["Polyéthylène haute densité (densité ≥ 0.94)<br/>390120 · partiel"]
    N390190["Autres polymères de l'éthylène<br/>390190 · manquant"]
    N390210["Polypropylène<br/>390210 · manquant"]
    N390230["Copolymères de propylène<br/>390230 · manquant"]
    N390311["Polystyrène expansible<br/>390311 · manquant"]
    N390319["Polystyrène (autre)<br/>390319 · manquant"]
    N390410["Poly(chlorure de vinyle) non mélangé<br/>390410 · manquant"]
    N390760["Poly(éthylène téréphtalate) (PET)<br/>390760 · partiel"]
    N390910["Résines uréiques<br/>390910 · partiel"]
  end
  subgraph S5["Demi-produits"]
    N390421["PVC mélangé non plastifié (compounds rigides)<br/>390421 · manquant"]
    N390422["PVC mélangé plastifié (compounds souples)<br/>390422 · manquant"]
    N391721["Tubes rigides en polyéthylène<br/>391721 · partiel"]
    N391722["Tubes rigides en polypropylène<br/>391722 · manquant"]
    N391723["Tubes rigides en PVC<br/>391723 · partiel"]
    N391732["Tubes souples en plastique, non renforcés<br/>391732 · manquant"]
    N391990["Plaques, feuilles et bandes autoadhésives en plastique<br/>391990 · manquant"]
    N392010["Films et feuilles en polyéthylène<br/>392010 · partiel"]
    N392020["Films et feuilles en polypropylène<br/>392020 · manquant"]
    N392030["Films et feuilles en polystyrène<br/>392030 · manquant"]
    N392043["Films et feuilles en PVC plastifié<br/>392043 · manquant"]
    N392062["Films et feuilles en PET<br/>392062 · manquant"]
    N392111["Plaques et feuilles alvéolaires en polystyrène<br/>392111 · absent"]
  end
  subgraph S6["Produits finis"]
    N391740["Accessoires de tuyauterie en plastique<br/>391740 · partiel"]
    N391810["Revêtements de sols et de murs en PVC<br/>391810 · manquant"]
    N392310["Boîtes, caisses et casiers en plastique<br/>392310 · manquant"]
    N392321["Sacs et sachets en polyéthylène<br/>392321 · partiel"]
    N392329["Sacs et sachets en autres plastiques (dont polypropylène tissé)<br/>392329 · manquant"]
    N392330["Bouteilles, flacons et bonbonnes en plastique<br/>392330 · partiel"]
    N392340["Bobines, fusettes, canettes en plastique<br/>392340 · manquant"]
    N392350["Bouchons, couvercles et capsules en plastique<br/>392350 · partiel"]
    N392390["Autres articles de transport ou d'emballage en plastique<br/>392390 · manquant"]
    N392410["Vaisselle et articles de table en plastique<br/>392410 · manquant"]
    N392490["Articles d'hygiène et de ménage en plastique (hors vaisselle)<br/>392490 · manquant"]
    N392510["Réservoirs et cuves en plastique (> 300 l)<br/>392510 · manquant"]
    N392520["Portes, fenêtres et cadres en plastique<br/>392520 · manquant"]
    N392590["Autres articles d'équipement pour la construction en plastique<br/>392590 · manquant"]
    N392610["Articles de bureau et fournitures scolaires en plastique<br/>392610 · manquant"]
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
  N290121 --> N390190
  N290122 --> N390230
  N290121 -.-> N390230
  N381519 -.-> N390110
  N381519 -.-> N390120
  N381519 -.-> N390210
  N390410 --> N390421
  N381230 -.-> N390421
  N390410 --> N390422
  N291732 --> N390422
  N390110 --> N391732
  N390410 -.-> N391732
  N390210 --> N391990
  N390319 --> N392030
  N390210 --> N392329
  N390210 --> N392340
  N390210 --> N392390
  N390120 -.-> N392390
  N390210 --> N392490
  N390410 --> N392590
  N390210 --> N392610
  N390319 -.-> N392610
```

Trait plein : intrant critique. Pointillé : intrant secondaire.

## 2. Statut des nœuds

Couvert : RCA ≥ 1. Partiel : production locale attestée par une source publique. Manquant : importé, sans production attestée. Absent : ni importé ni produit. « À vérifier » signale un statut que les sources ne tranchent pas.

| HS6 | Produit | Étape | Statut | RCA | RCA hors hydroc. | Importations (USD) | Exportations (USD) | Droit | Preuve |
|---|---|---|---|--:|--:|--:|--:|--:|---|
| 250100 | Sel (chlorure de sodium) | 1 | partiel | 0,11 | 1,05 | 1,2 M | 1,2 M | 15 % | production locale attestée par une source publique. ENASEL, producteur public (Constantine, salins d'El Outaya et d'Ouled Zouai) ; besoins nationaux d'environ 575 000 t dont 48 % importés (ministère des Mines, 2021) [S22](https://algerie-eco.com/2021/01/06/inauguration-samedi-dune-usine-de-sel-raffine-a-biskra/) [S23](https://algerie-eco.com/?p=150021) |
| 271000 | Produits pétroliers raffinés (dont naphta) | 1 | couvert | 3,74 |  | 162,2 M | 8,65 Md | 0 % | RCA ≥ 1.   |
| 271112 | Propane liquéfié | 1 | couvert | 11,30 |  | 49,6 M | 1,75 Md | 15 % | RCA ≥ 1.   |
| 271121 | Gaz naturel (état gazeux) | 1 | couvert | 25,93 |  | 0 k | 15,29 Md | 5 % | RCA ≥ 1.   |
| 280110 | Chlore | 2 | absent | 0,09 | 0,78 | 232 k | 75 k | 15 % | ni importé ni produit.   |
| 290121 | Éthylène | 2 | manquant | 0,00 | 0,00 | 23,6 M | 0 k | 5 % | pas de production locale selon les sources citées. L'éthylène du CP2K est importé ; l'ancienne unité de Skikda (120 000 t/an) a été jugée non compétitive en 2013 ; le nouveau vapocraqueur est en études, contrats non attribués (octobre 2026) [S20](https://maghrebemergent.news/fr/petrochimie-les-projets-de-sonatrach-peuvent-ils-reduire-la-facture-des-importations-algeriennes/) [S21](https://observalgerie.com/2026/10/25/economie/algerie-4-groupes-etrangers-en-lice-pour-des-projets-de-sonatrach) [S2](https://www.mees.com/2013/12/6/refining-petrochemicals/sonatrach-to-replace-skikda-plastics-complex/9154cc50-6df7-11e7-ac98-d3b564145f5c) |
| 290122 | Propène (propylène) | 2 | absent | 0,00 | 0,00 | 0 k | 0 k | 15 % | pas de production locale selon les sources citées. Projet STEP Arzew (déshydrogénation du propane) ; mise en service non confirmée [S3](https://sonatrach.com/actualites/oran-lusine-de-production-de-polypropylene-darzew-entrera-en-production-en-2025) |
| 290220 | Benzène | 2 | couvert | 1,06 | 8,63 | 781 k | 27,1 M | 15 % | RCA ≥ 1.   |
| 290243 | p-Xylène | 2 | absent | 0,00 | 0,00 | 1 k | 0 k | 15 % | ni importé ni produit.   |
| 290511 | Méthanol | 2 | partiel | 0,90 | 7,97 | 234 k | 26,4 M | 15 % | production locale attestée par une source publique. Complexe CP1Z d'Arzew ; exportations observées dans BACI [S1](https://sonatrach.com/refining-petrochemicals/) |
| 310210 | Urée | 2 | couvert | 22,48 | 195,92 | 884 k | 1,56 Md | 15 % | RCA ≥ 1.   |
| 290250 | Styrène | 3 | absent | 0,00 | 0,00 | 811 k | 0 k | 15 % | ni importé ni produit.   |
| 290321 | Chlorure de vinyle | 3 | absent | 0,00 | 0,00 | 1 k | 0 k | 15 % | ni importé ni produit.   |
| 290531 | Éthylène glycol | 3 | manquant | 0,00 | 0,00 | 7,0 M | 12 k | 15 % | importations seules.   |
| 291211 | Formaldéhyde (méthanal) | 3 | partiel | 0,00 | 0,00 | 16 k | 0 k | 15 % | production locale attestée par une source publique. Formol produit au CP1Z ; projet Souakri annoncé à Mostaganem (S11) [S1](https://sonatrach.com/refining-petrochemicals/) |
| 291736 | Acide téréphtalique et ses sels | 3 | absent | 0,00 | 0,00 | 3 k | 0 k | 15 % | ni importé ni produit.   |
| 381519 | Catalyseurs supportés (dont catalyseurs de polymérisation) | 3 | manquant · hors filière | 0,00 | 0,00 | 11,8 M | 0 k | 15 % | importations seules.   |
| 280300 | Noir de carbone | 4 | manquant · hors filière | 0,00 | 0,00 | 3,0 M | 0 k | 15 % | importations seules.   |
| 291732 | Orthophtalates de dioctyle (plastifiant) | 4 | manquant · hors filière | 0,00 | 0,00 | 14,4 M | 0 k | 5 % | importations seules.   |
| 320611 | Pigments à base de dioxyde de titane | 4 | manquant · hors filière | 0,00 | 0,01 | 34,4 M | 20 k | 5 % | importations seules.   |
| 381230 | Stabilisants et antioxydants pour plastiques | 4 | manquant · hors filière | 0,00 | 0,00 | 16,7 M | 2 k |  | importations seules.   |
| 390110 | Polyéthylène de densité < 0.94 (PEBD et PEBD linéaire) | 4 | manquant | 0,00 | 0,00 | 199,4 M | 12 k | 5 % | pas de production locale selon les sources citées. Déclaration ministérielle : pas de production nationale de résines [S4](https://maghrebemergent.news/fr/matiere-premiere-plastique-rezig-importation-pme/) |
| 390120 | Polyéthylène haute densité (densité ≥ 0.94) | 4 | partiel | 0,01 | 0,09 | 291,2 M | 610 k | 5 % | production locale attestée par une source publique. CP2K Skikda : 34 198 t produites en 2024 (+101 % sur 2023) pour une capacité de 130 000 t/an ; l'éthylène est importé [S16](https://algerie-eco.com/2025/12/03/sonatrach-publie-son-rapport-annuel-2024/) [S19](https://www.oilmines.gov.dz/?rubrique=produits-petroliers) [S1](https://sonatrach.com/refining-petrochemicals/) |
| 390190 | Autres polymères de l'éthylène | 4 | manquant | 0,00 | 0,03 | 52,4 M | 179 k | 5 % | importations seules.   |
| 390210 | Polypropylène | 4 | manquant | 0,01 | 0,10 | 208,5 M | 855 k | 5 % | pas de production locale selon les sources citées. Projet STEP Arzew (550 000 t/an) ; mise en service non confirmée [S3](https://sonatrach.com/actualites/oran-lusine-de-production-de-polypropylene-darzew-entrera-en-production-en-2025) |
| 390230 | Copolymères de propylène | 4 | manquant | 0,00 | 0,01 | 19,6 M | 17 k | 5 % | importations seules.   |
| 390311 | Polystyrène expansible | 4 | manquant | 0,00 | 0,00 | 28,8 M | 0 k | 5 % | importations seules.   |
| 390319 | Polystyrène (autre) | 4 | manquant | 0,00 | 0,01 | 27,8 M | 12 k | 5 % | importations seules.   |
| 390410 | Poly(chlorure de vinyle) non mélangé | 4 | manquant | 0,00 | 0,00 | 139,7 M | 7 k | 5 % | pas de production locale selon les sources citées. Déclaration ministérielle : pas de production nationale de résines [S4](https://maghrebemergent.news/fr/matiere-premiere-plastique-rezig-importation-pme/) |
| 390760 | Poly(éthylène téréphtalate) (PET) | 4 | partiel | 0,36 | 3,18 | 327,6 M | 15,0 M |  | production locale attestée par une source publique. Production de PET recyclé (paillettes, feuilles) exportée, notamment depuis Aïn Defla ; aucune production de résine vierge trouvée [S17](https://algerie-eco.com/2024/09/28/ain-defla-516-tonnes-daluminium-et-de-polyethylene-terephtalate-exportees-en-septembre/) [S7](https://www.algerie360.com/specialisee-dans-la-fabrication-de-preformes-et-de-bouchons-en-polyethylenelentreprise-francaise-sgt-ouvre-une-deuxieme-usine-en-algerie/) |
| 390910 | Résines uréiques | 4 | partiel | 0,00 | 0,00 | 18,8 M | 0 k | 5 % | production locale attestée par une source publique. Résines produites au CP1Z ; volumes non publiés [S1](https://sonatrach.com/refining-petrochemicals/) |
| 390421 | PVC mélangé non plastifié (compounds rigides) | 5 | manquant (à vérifier) | 0,00 | 0,02 | 9,2 M | 7 k | 5 % | aucune source trouvée ; production locale plausible (transformation).   |
| 390422 | PVC mélangé plastifié (compounds souples) | 5 | manquant (à vérifier) | 0,05 | 0,47 | 26,5 M | 229 k | 5 % | aucune source trouvée ; production locale plausible (transformation).   |
| 391721 | Tubes rigides en polyéthylène | 5 | partiel | 0,19 | 1,75 | 16,9 M | 1,2 M | 15 % | production locale attestée par une source publique. Chiali Tubes ; Setif Pipe ; Cite Tubes [S5](https://algerie-eco.com/2024/08/22/sidi-bel-abbes-exportation-de-tubes-de-polyethylene-et-de-rond-a-beton-vers-la-mauritanie/) [S6](https://www.novojob.com/entreprise/spa-chiali-tube/presentation) [S12](https://issuu.com/maghrebex/docs/industrie-algerie-2/88) |
| 391722 | Tubes rigides en polypropylène | 5 | manquant (à vérifier) | 0,00 | 0,01 | 3,3 M | 3 k | 15 % | aucune source trouvée ; production locale plausible (transformation).   |
| 391723 | Tubes rigides en PVC | 5 | partiel | 0,02 | 0,19 | 4,8 M | 96 k | 15 % | production locale attestée par une source publique. Chiali Tubes ; Setif Pipe ; Cite Tubes [S6](https://www.novojob.com/entreprise/spa-chiali-tube/presentation) [S12](https://issuu.com/maghrebex/docs/industrie-algerie-2/88) |
| 391732 | Tubes souples en plastique, non renforcés | 5 | manquant (à vérifier) | 0,03 | 0,23 | 24,6 M | 322 k | 15 % | aucune source trouvée ; production locale plausible (transformation).   |
| 391990 | Plaques, feuilles et bandes autoadhésives en plastique | 5 | manquant (à vérifier) | 0,00 | 0,01 | 45,4 M | 37 k | 15 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392010 | Films et feuilles en polyéthylène | 5 | partiel | 0,06 | 0,58 | 53,6 M | 2,8 M | 13 % | production locale attestée par une source publique. Sofiplast ; Agro-Film ; Pack Flow [S9](https://www.macplas.it/en/technology/extrusion/encore-colines-algeria) [S10](https://www.djazagro.com/en/news-trends/News/Agro-film) [S15](https://emploitic.com/entreprises/sarl-pack-flow/offres-d-emploi/services/operateur-sur-machine-ycwqa) |
| 392020 | Films et feuilles en polypropylène | 5 | manquant (à vérifier) | 0,00 | 0,01 | 88,0 M | 58 k | 15 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392030 | Films et feuilles en polystyrène | 5 | manquant (à vérifier) | 0,04 | 0,42 | 3,7 M | 215 k | 15 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392043 | Films et feuilles en PVC plastifié | 5 | manquant (à vérifier) | 0,00 | 0,02 | 16,6 M | 15 k | 15 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392062 | Films et feuilles en PET | 5 | manquant (à vérifier) | 0,00 | 0,03 | 16,0 M | 64 k | 15 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392111 | Plaques et feuilles alvéolaires en polystyrène | 5 | absent | 0,00 | 0,01 | 660 k | 4 k | 15 % | ni importé ni produit.   |
| 391740 | Accessoires de tuyauterie en plastique | 6 | partiel | 0,01 | 0,13 | 28,0 M | 290 k | 15 % | production locale attestée par une source publique. Setif Pipe (accessoires) [S12](https://issuu.com/maghrebex/docs/industrie-algerie-2/88) |
| 391810 | Revêtements de sols et de murs en PVC | 6 | manquant (à vérifier) | 0,00 | 0,01 | 11,6 M | 41 k | 15 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392310 | Boîtes, caisses et casiers en plastique | 6 | manquant (à vérifier) | 0,02 | 0,20 | 6,6 M | 698 k | 30 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392321 | Sacs et sachets en polyéthylène | 6 | partiel | 0,00 | 0,02 | 3,9 M | 95 k | 30 % | production locale attestée par une source publique. Agro-Film (sacs) [S10](https://www.djazagro.com/en/news-trends/News/Agro-film) |
| 392329 | Sacs et sachets en autres plastiques (dont polypropylène tissé) | 6 | manquant (à vérifier) | 0,01 | 0,06 | 11,5 M | 100 k | 30 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392330 | Bouteilles, flacons et bonbonnes en plastique | 6 | partiel | 0,13 | 1,14 | 26,8 M | 3,6 M | 30 % | production locale attestée par une source publique. SGT Algérie ; Général Plast (préformes et bouteilles) [S7](https://www.algerie360.com/specialisee-dans-la-fabrication-de-preformes-et-de-bouchons-en-polyethylenelentreprise-francaise-sgt-ouvre-une-deuxieme-usine-en-algerie/) [S8](https://www.univ-bejaia.dz/jspui/bitstream/123456789/27001/1/000189.pdf) |
| 392340 | Bobines, fusettes, canettes en plastique | 6 | manquant (à vérifier) | 0,00 | 0,00 | 2,1 M | 1 k | 30 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392350 | Bouchons, couvercles et capsules en plastique | 6 | partiel | 0,04 | 0,34 | 48,2 M | 1,0 M | 23 % | production locale attestée par une source publique. SGT Algérie (bouchons) [S7](https://www.algerie360.com/specialisee-dans-la-fabrication-de-preformes-et-de-bouchons-en-polyethylenelentreprise-francaise-sgt-ouvre-une-deuxieme-usine-en-algerie/) |
| 392390 | Autres articles de transport ou d'emballage en plastique | 6 | manquant (à vérifier) | 0,03 | 0,30 | 15,1 M | 846 k | 30 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392410 | Vaisselle et articles de table en plastique | 6 | manquant (à vérifier) | 0,00 | 0,03 | 11,8 M | 124 k | 30 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392490 | Articles d'hygiène et de ménage en plastique (hors vaisselle) | 6 | manquant (à vérifier) | 0,01 | 0,08 | 12,2 M | 248 k | 30 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392510 | Réservoirs et cuves en plastique (> 300 l) | 6 | manquant (à vérifier) | 0,08 | 0,75 | 1,4 M | 225 k | 30 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392520 | Portes, fenêtres et cadres en plastique | 6 | manquant (à vérifier) | 0,00 | 0,01 | 2,0 M | 16 k | 30 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392590 | Autres articles d'équipement pour la construction en plastique | 6 | manquant (à vérifier) | 0,01 | 0,04 | 16,1 M | 84 k | 30 % | aucune source trouvée ; production locale plausible (transformation).   |
| 392610 | Articles de bureau et fournitures scolaires en plastique | 6 | manquant (à vérifier) | 0,00 | 0,00 | 7,7 M | 1 k | 30 % | aucune source trouvée ; production locale plausible (transformation).   |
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
| Éthylène | Polyéthylène de densité < 0.94 (PEBD et PEBD linéaire) | critique | Polymérisation haute pression de l'éthylène |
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
| Polyéthylène de densité < 0.94 (PEBD et PEBD linéaire) | Films et feuilles en polyéthylène | critique | Extrusion-soufflage de films ; le PEBD est la résine de base |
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
| Polyéthylène de densité < 0.94 (PEBD et PEBD linéaire) | Sacs et sachets en polyéthylène | critique | Extrusion-soufflage de gaine puis soudure |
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
| Éthylène | Autres polymères de l'éthylène | critique | Polymérisation de l'éthylène avec comonomères |
| Propène (propylène) | Copolymères de propylène | critique | Copolymérisation du propène |
| Éthylène | Copolymères de propylène | secondaire | Comonomère éthylène (copolymères statistiques et à impact) |
| Catalyseurs supportés (dont catalyseurs de polymérisation) | Polyéthylène de densité < 0.94 (PEBD et PEBD linéaire) | secondaire | Catalyseur consommé en très faible quantité ; importé et substituable entre fournisseurs |
| Catalyseurs supportés (dont catalyseurs de polymérisation) | Polyéthylène haute densité (densité ≥ 0.94) | secondaire | Catalyseur Ziegler-Natta ou chrome ; très faible quantité |
| Catalyseurs supportés (dont catalyseurs de polymérisation) | Polypropylène | secondaire | Catalyseur Ziegler-Natta ; très faible quantité |
| Poly(chlorure de vinyle) non mélangé | PVC mélangé non plastifié (compounds rigides) | critique | Compoundage de la résine PVC avec stabilisants |
| Stabilisants et antioxydants pour plastiques | PVC mélangé non plastifié (compounds rigides) | secondaire | Stabilisants thermiques |
| Poly(chlorure de vinyle) non mélangé | PVC mélangé plastifié (compounds souples) | critique | Compoundage de la résine PVC |
| Orthophtalates de dioctyle (plastifiant) | PVC mélangé plastifié (compounds souples) | critique | Plastifiant (au moins 6 % selon la définition du code) |
| Polyéthylène de densité < 0.94 (PEBD et PEBD linéaire) | Tubes souples en plastique, non renforcés | critique | Extrusion de tubes souples en PE basse densité |
| Poly(chlorure de vinyle) non mélangé | Tubes souples en plastique, non renforcés | secondaire | Tubes souples en PVC plastifié |
| Polypropylène | Plaques, feuilles et bandes autoadhésives en plastique | critique | Film de polypropylène bi-orienté, support des rubans adhésifs |
| Polystyrène (autre) | Films et feuilles en polystyrène | critique | Extrusion de films de polystyrène |
| Polypropylène | Sacs et sachets en autres plastiques (dont polypropylène tissé) | critique | Bandelettes de polypropylène tissées (raffia) |
| Polypropylène | Bobines, fusettes, canettes en plastique | critique | Injection |
| Polypropylène | Autres articles de transport ou d'emballage en plastique | critique | Injection ou thermoformage ; code hétérogène donc lien indicatif |
| Polyéthylène haute densité (densité ≥ 0.94) | Autres articles de transport ou d'emballage en plastique | secondaire | Injection en PEHD |
| Polypropylène | Articles d'hygiène et de ménage en plastique (hors vaisselle) | critique | Injection |
| Poly(chlorure de vinyle) non mélangé | Autres articles d'équipement pour la construction en plastique | critique | Extrusion de profilés et accessoires |
| Polypropylène | Articles de bureau et fournitures scolaires en plastique | critique | Injection |
| Polystyrène (autre) | Articles de bureau et fournitures scolaires en plastique | secondaire | Injection de polystyrène |

Sources des liens : PlasticsEurope, Eco-profiles of the European plastics industry ; Ullmann's Encyclopedia of Industrial Chemistry, article Plastics, Processing (procédés de transformation); Weissermel K., Arpe H.-J., Industrial Organic Chemistry, 4e éd., Wiley-VCH, 2003 (procédés de la pétrochimie de base). Ces ouvrages de référence n'ont pas été consultés en ligne dans cette session : les liens sont à faire relire par un ingénieur procédés.

## 4. Capacités non marchandes

| Capacité | Type | État | Requise par | Preuve |
|---|---|---|---|---|
| Gaz, éthane et propane disponibles comme charge | ressource | disponible | 4 produits | Exportations de gaz naturel et de propane observées dans BACI [BACI](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37) |
| Vapocraqueur en service | infrastructure | manquante | 1 produits | Ancienne unité arrêtée ; l'éthylène du CP2K est importé ; nouveau vapocraqueur en études (contrats non attribués en octobre 2026) [S2](https://www.mees.com/2013/12/6/refining-petrochemicals/sonatrach-to-replace-skikda-plastics-complex/9154cc50-6df7-11e7-ac98-d3b564145f5c) [S20](https://maghrebemergent.news/fr/petrochimie-les-projets-de-sonatrach-peuvent-ils-reduire-la-facture-des-importations-algeriennes/) [S21](https://observalgerie.com/2026/10/25/economie/algerie-4-groupes-etrangers-en-lice-pour-des-projets-de-sonatrach) |
| Unité de déshydrogénation du propane | infrastructure | manquante | 1 produits | Projet STEP Arzew ; mise en service non confirmée [S3](https://sonatrach.com/actualites/oran-lusine-de-production-de-polypropylene-darzew-entrera-en-production-en-2025) |
| Reformage et extraction des aromatiques | infrastructure | partielle | 2 produits | Benzène exporté ; aucun flux de p-xylène [BACI](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37) |
| Électrolyse chlore-soude | infrastructure | inconnue | 1 produits | Aucune source publique trouvée dans cette session  |
| Électricité industrielle disponible | infrastructure | disponible | 8 produits | Exportations d'électricité observées dans BACI (code 271600) [BACI](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37) |
| Zones pétrochimiques portuaires avec utilités (Arzew ; Skikda) | infrastructure | disponible | 15 produits | Complexes existants listés par Sonatrach [S1](https://sonatrach.com/refining-petrochemicals/) |
| Ingénieurs et opérateurs de procédés pétrochimiques | competence | disponible | 8 produits | Complexes en exploitation (CP1Z) [S1](https://sonatrach.com/refining-petrochemicals/) |
| Licences et maîtrise des procédés de polymérisation | competence | partielle | 9 produits | PEHD produit au CP2K (S16) et projet de polypropylène ; rien pour les autres résines [S1](https://sonatrach.com/refining-petrochemicals/) [S3](https://sonatrach.com/actualites/oran-lusine-de-production-de-polypropylene-darzew-entrera-en-production-en-2025) [S16](https://algerie-eco.com/2025/12/03/sonatrach-publie-son-rapport-annuel-2024/) |
| Parc d'extrudeuses et de presses à injecter | infrastructure | disponible | 29 produits | Tissu de transformateurs existant ; machines importées [S14](https://www.teamfrance-export.fr/fiche-marche/industrie/industries-du-futur-materiaux-et-process/DZ) [S12](https://issuu.com/maghrebex/docs/industrie-algerie-2/88) |
| Conception et maintenance de moules et d'outillages | competence | inconnue | 10 produits | Aucune source publique trouvée dans cette session  |
| Conformité au contact alimentaire et laboratoires d'essai | norme | inconnue | 9 produits | Aucune source publique trouvée dans cette session  |
| Certification des tubes pour l'eau potable et le gaz | norme | inconnue | 5 produits | Aucune source publique trouvée dans cette session  |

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
- **Couverture** : estimated : 53, missing : 2 (sur 55 nœuds).
- **Limites** : Valeur estimée. Le numérateur ignore la production locale déjà vendue sur le marché intérieur. Le dénominateur est une approximation grossière : les exportations d'un pays ne sont pas la capacité d'une usine. Une vraie échelle minimale efficace vient d'études d'ingénierie par procédé.

### Probabilité de réussite (`f_probabilite`)

- **Famille** : Faisabilité. **Type** : calculé. **Sens** : plus haut = plus favorable. **Poids par défaut** : 4. **Normalisation** : minmax.
- **Définition** : Probabilité qu'un pays qui ne produit pas ce bien parvienne à l'exporter avec avantage comparatif dans les dix ans, estimée sur l'expérience de 149 pays. La proximité avec ce que le pays fait déjà donne la probabilité a priori ; chaque intrant critique déjà produit localement l'augmente. Lancer un intrant dans une vague antérieure l'augmente aussi.
- **Formule** : logit P = a + b × proximité + c × part des intrants critiques disponibles + d × [le produit a des intrants critiques] ; a, b, c, d estimés par régression logistique sur les couples (pays, produit) sans avantage comparatif en 2012, issue : RCA ≥ 1 en 2022-2024
- **Source** : BACI (CEPII) 2012 et 2022-2024, réseau intrant → produit de l'outil ; estimation dans pipeline/build/bayes.py, <https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37>, 2012-2024.
- **Couverture** : calculé par le moteur à partir du graphe et des données ci-dessus.
- **Limites** : Modèle estimé sur des exportations : une production réussie mais vendue seulement sur le marché intérieur compte comme un échec. Les liens intrant → produit des filières automatiques sont eux-mêmes estimés. Le pouvoir prédictif est correct sans être élevé (AUC d'environ 0,75 sur des pays mis de côté) ; les intrants ajoutent peu à la prédiction mais leur effet est net (cote multipliée par environ 2,4 quand tous sont produits). Très corrélé à la proximité des savoir-faire : leur donner à tous deux un poids élevé compte la proximité deux fois.

### Proximité des savoir-faire (`f_proximite`)

- **Famille** : Faisabilité. **Type** : donnée. **Sens** : plus haut = plus favorable. **Poids par défaut** : 3. **Normalisation** : minmax.
- **Définition** : Mesure à quel point le produit ressemble à ce que l'Algérie exporte déjà avec avantage comparatif. Plus la proximité est forte, plus les compétences nécessaires existent déjà.
- **Formule** : 1 − distance, où distance = part (pondérée par la proximité entre produits) des produits voisins que le pays n'exporte pas avec RCA ≥ 1
- **Source** : Growth Lab, Atlas of Economic Complexity, International Trade Data (HS 12), <https://doi.org/10.7910/DVN/YAVJDF>, 2024.
- **Couverture** : real : 55 (sur 55 nœuds).
- **Limites** : Publié au niveau HS4 : tous les HS6 d'une même position reçoivent la même valeur. Calculé sur les exportations : dominé par les hydrocarbures dans le cas algérien, et aveugle aux savoir-faire tournés vers le marché intérieur.

### Ressources naturelles (`f_ressources`)

- **Famille** : Faisabilité. **Type** : donnée. **Sens** : plus haut = plus favorable. **Poids par défaut** : 2. **Normalisation** : direct.
- **Définition** : Indique si la matière ou l'énergie qui fait l'essentiel du coût du produit est une ressource algérienne.
- **Formule** : 100 si le produit dérive directement d'une ressource nationale (gaz, propane, naphta, sel) ; 50 s'il en dérive par un intermédiaire ; 0 sinon
- **Source** : Jugement documenté par nœud (data/manual/nodes.csv, colonnes ressource et ressource_note), 2026.
- **Couverture** : estimated : 55 (sur 55 nœuds).
- **Limites** : Valeur estimée, à trois niveaux seulement. Ne dit rien du prix auquel la ressource est cédée à l'industrie, ni de son coût d'opportunité à l'exportation.

### Coût en ressources domestiques (DRC) (`c_drc`)

- **Famille** : Coût. **Type** : calculé. **Sens** : plus bas = plus favorable. **Poids par défaut** : 4. **Normalisation** : bornes.
- **Définition** : Combien de ressources nationales (travail, capital) il faut dépenser pour économiser un dollar d'importation. En dessous de 1, produire localement coûte moins cher au pays qu'importer. Le résultat dépend du taux de change choisi.
- **Formule** : DRC = (travail en DZD / taux de change + charge du capital en USD) / valeur ajoutée aux prix mondiaux, par dollar de production. Travail = emplois par dollar (Eurostat) × coût salarial annuel (salaire net ONS 2022 × 12 × 1,5). Capital = (investissement / production) / 7 % × (8 % + 7 %). Valeur ajoutée = 1 − Σ coefficient × prix mondial de l'intrant / prix mondial du produit (BACI 2015-2024) ; à défaut, part de la branche dans l'UE.
- **Source** : Eurostat SBS (structure de coût), ONS (salaire moyen 2022), BACI (prix unitaires mondiaux), coefficients techniques de data/manual/edges.csv, <https://ec.europa.eu/eurostat/databrowser/view/sbs_ovw_act/default/table>, 2015-2024.
- **Couverture** : calculé par le moteur à partir du graphe et des données ci-dessus.
- **Limites** : DRC indicatif, pas un DRC mesuré : il suppose la technologie européenne (emplois et capital par dollar produit) et des prix de référence mondiaux moyens 2015-2024. Il ignore les coûts propres à l'Algérie (logistique, financement, délais) et valorise l'énergie à son prix mondial, conformément à la méthode, et non au prix intérieur subventionné. Les paramètres (salaire, charges, productivité, coût du capital) se règlent dans config/projet.yaml. Un vrai DRC demande des comptes d'exploitation par procédé.

### Investissement initial (`c_investissement`)

- **Famille** : Coût. **Type** : donnée. **Sens** : plus bas = plus favorable. **Poids par défaut** : 3. **Normalisation** : logminmax.
- **Définition** : Ordre de grandeur du capital à engager pour une unité de production typique de la branche. Un complexe pétrochimique demande des centaines de millions de dollars ; un atelier de transformation quelques millions.
- **Formule** : capital de l'entreprise type = (investissement corporel annuel de la branche / nombre d'entreprises) / taux de dépréciation (7 %), en millions de dollars
- **Source** : Eurostat, statistiques structurelles d'entreprises (sbs_ovw_act), UE à 27, branche NACE à 4 chiffres, <https://ec.europa.eu/eurostat/databrowser/view/sbs_ovw_act/default/table>, 2022.
- **Couverture** : estimated : 53, missing : 2 (sur 55 nœuds).
- **Limites** : Valeur estimée au niveau de la branche, pas du produit : tous les HS6 d'une même branche reçoivent la même valeur. L'entreprise moyenne européenne n'est pas l'usine de taille efficace ; le capital est déduit du flux d'investissement sous l'hypothèse d'un état stationnaire. À remplacer par les montants des projets déclarés à l'AAPI (V2).

### Surcoût pour l'aval en cas de protection (`c_surcout_aval`)

- **Famille** : Coût. **Type** : calculé. **Sens** : plus bas = plus favorable. **Poids par défaut** : 3. **Normalisation** : logminmax.
- **Définition** : Ce que paieraient en plus, chaque année, les utilisateurs algériens du produit (industries en aval, puis consommateurs) si on le protégeait par un droit ou une restriction.
- **Formule** : surcoût = taux de protection hypothétique × importations annuelles du produit. Les utilisateurs en aval du graphe sont listés.
- **Source** : BACI (importations) ; WITS-TRAINS (droit appliqué actuel, pour information), <https://wits.worldbank.org>, 2022-2024 ; 2023.
- **Couverture** : calculé par le moteur à partir du graphe et des données ci-dessus.
- **Limites** : Borne haute de court terme : suppose que toute la demande importée paie le surcoût. Ce n'est pas un taux de protection effective : il faudrait les coefficients d'intrants de chaque utilisateur, absents en V1. La répartition du surcoût entre utilisateurs n'est pas calculable sans données de douane par entreprise (V2).

### Emplois (`v_emplois`)

- **Famille** : Valeur. **Type** : donnée. **Sens** : plus haut = plus favorable. **Poids par défaut** : 2. **Normalisation** : minmax.
- **Définition** : Nombre d'emplois directs par million de dollars de production dans la branche du produit. La transformation des plastiques emploie trois à cinq fois plus de personnes par dollar produit que la pétrochimie.
- **Formule** : personnes occupées / valeur de la production de la branche (UE à 27), convertie en dollars au taux moyen BCE 2022-2024
- **Source** : Eurostat, statistiques structurelles d'entreprises (sbs_ovw_act), UE à 27, branche NACE à 4 chiffres, <https://ec.europa.eu/eurostat/databrowser/view/sbs_ovw_act/default/table>, 2022.
- **Couverture** : estimated : 55 (sur 55 nœuds).
- **Limites** : Valeur estimée au niveau de la branche. La productivité européenne est plus élevée : en Algérie, le nombre d'emplois par dollar sera plus grand, mais l'ordre entre branches devrait se conserver. Deux cellules confidentielles (fabrication d'autres articles en plastique, engrais) sont complétées par différence avec la branche parente ou par la branche parente. À remplacer par les effectifs CNAS (V2).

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
- **Couverture** : real : 55 (sur 55 nœuds).
- **Limites** : Taille de marché brute : ni la distance, ni les coûts de transport, ni les concurrents déjà installés, ni les règles d'origine ne sont pris en compte.

### Gain espéré en aval (`v_gain_aval`)

- **Famille** : Valeur. **Type** : calculé. **Sens** : plus haut = plus favorable. **Poids par défaut** : 3. **Normalisation** : logminmax.
- **Définition** : Ce que la production locale de ce bien rapporte aux produits qui en dépendent : la hausse de leur probabilité de réussite, multipliée par leurs importations. Un intrant critique de produits très importés obtient un gain élevé ; un intrant secondaire ou sans client local n'en a pas.
- **Formule** : Σ sur les produits c qui utilisent ce bien comme intrant critique et ne sont pas encore disponibles : [P(c | ce bien disponible) − P(c | sans lui)] × importations de c
- **Source** : Modèle de probabilité de réussite (voir f_probabilite) et BACI, 2012-2024.
- **Couverture** : calculé par le moteur à partir du graphe et des données ci-dessus.
- **Limites** : Ne regarde que les clients directs du produit, et seulement leurs intrants critiques. Hérite des limites du modèle de probabilité et du réseau intrant → produit. Recoupe en partie l'effet d'entraînement : garder les deux à poids élevé compte deux fois la position en amont.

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
- **Couverture** : real : 55 (sur 55 nœuds).
- **Limites** : Publié au niveau HS4. Très corrélé à la complexité sur une filière étroite : risque de double comptage si les deux critères ont un poids élevé.

### Complexité du produit (PCI) (`v_pci`)

- **Famille** : Valeur. **Type** : donnée. **Sens** : plus haut = plus favorable. **Poids par défaut** : 3. **Normalisation** : minmax.
- **Définition** : Niveau de savoir-faire que suppose le produit, déduit des pays qui l'exportent : un produit complexe est exporté par peu de pays, eux-mêmes diversifiés.
- **Formule** : Product Complexity Index du Growth Lab (méthode des réflexions)
- **Source** : Growth Lab, Atlas of Economic Complexity, International Trade Data (HS 12), <https://doi.org/10.7910/DVN/YAVJDF>, 2024.
- **Couverture** : real : 55 (sur 55 nœuds).
- **Limites** : Publié au niveau HS4. La complexité mesure qui exporte, pas la difficulté technique réelle : les produits liés aux hydrocarbures ressortent peu complexes parce que des pays peu diversifiés les exportent.

## 6. Avertissements

- Réseaux publiés non diffusés (O'Clery et al. 2025, Fessina et al. 2025, Karbevska et Hidalgo 2025) : la plasturgie est saisie à la main ; les autres filières utilisent un réseau automatique (BEA 2017 + commerce BACI + intitulés), à faire valider par des experts.
- Proximité, complexité et gain d'opportunité recalculés au niveau HS6 sur BACI ; la valeur HS4 du Growth Lab est conservée pour comparaison.
- Emplois, intensité en capital et DRC estimés sur la structure des branches de l'UE (Eurostat) et le salaire moyen algérien (ONS 2022) : ordres de grandeur, pas des mesures algériennes.
- Taux de change parallèle : à saisir par l'utilisateur.
