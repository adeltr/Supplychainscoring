# Recette de la version 1.1

Contrôles faits le 22 novembre 2026 sur la branche `claude/ecstatic-ramanujan-ahaltw`.

## Ce qui a changé depuis la version 1

| Point manquant en V1 | Traitement en V1.1 |
|---|---|
| DRC, investissement et emplois sans donnée | Estimés pour 58 produits sur 60 : structure des branches de l'UE (Eurostat, NACE à 4 chiffres), salaire moyen algérien (ONS 2022), prix mondiaux (BACI). Valeurs de démonstration supprimées. |
| Classement biaisé vers l'amont | Corrigé en partie : la transformation entre dès les vagues 3 et 4 du scénario équilibré (vagues 7 à 13 en V1). |
| Graphe saisi à la main | Les deux réseaux publiés ont été vérifiés : ni l'un ni l'autre n'est diffusé (données d'entreprises sous licence ou confidentielles). Le graphe reste manuel, mais chaque lien critique a désormais un coefficient technique sourcé (stœchiométrie ou rendement). |
| Statuts douteux en tête de liste | PEHD : partiel (34 198 t en 2024, rapport annuel de Sonatrach). PET : partiel, recyclé seulement. Éthylène : manquant, importé pour le CP2K. Sel : partiel (ENASEL). |
| Prototype de référence | Toujours absent : à fournir. |
| Granularité | 60 produits au lieu de 46. Complexité et proximité au niveau HS6 (au lieu de HS4). Séries annuelles 2012-2024. Prix unitaires mondiaux. Valeur ajoutée aux prix mondiaux par produit. Taux de protection effective par produit. Branche NACE de référence par produit. |

## Résultats des contrôles

| Contrôle | Résultat | Preuve |
|---|---|---|
| Tests du pipeline | 30 passent (dont 10 sur les nouveaux indicateurs, calculés à la main) | `python3 -m pytest pipeline/tests` |
| Tests du moteur | 40 passent, dont les 7 cas de la chaîne A → B → C et le DRC indicatif | `npm test` |
| Test de bout en bout | passe : affichage = moteur ; exclusion DRC ≥ 1 ; fiche avec économie du maillon et séries ; comparaison A = A ; robustesse reproductible ; aucune erreur de console ; pas de débordement à 400 px | `node web/tests/e2e.mjs` |
| Contrôle croisé de la complexité HS6 | corrélation avec le Growth Lab (HS4) : 0,87 (complexité), 0,88 (proximité), 0,84 (gain d'opportunité) | `pipeline/build/complexity.py` |
| P1 : pas de restriction sans chiffrage | protection recommandable seulement si le surcoût aval est chiffré ; la fiche donne aussi la protection effective actuelle | test « protection : refusée sans impact aval chiffré » |
| P2 : chaque maillon avec ses intrants | score recalculé à chaque vague ; valeur ajoutée calculée avec les intrants | tests du moteur et de `enrich` |
| P3 : pas de désignation | aucune formulation désignant une entreprise | recherche textuelle ; test e2e |
| P4 : pas de donnée inventée | 660 valeurs : 55 % réelles, 45 % estimées, 4 manquantes, aucune de démonstration ; chaque estimation cite sa source et ses hypothèses | `meta.json`, schémas |
| Extensibilité | un critère ajouté par fichier seul est pris par le pipeline, le moteur et l'interface | tests dédiés |
| Performance | séquençage : 4 ms ; 1 000 tirages Monte Carlo : 3,8 s, par tranches | mesure |

## Anomalies et limites restantes

| Gravité | Point | Suite |
|---|---|---|
| gênante | Emplois, investissement et DRC sont des estimations de branche, à technologie européenne : tous les produits d'une même branche partagent la même intensité en travail et en capital. | Effectifs CNAS et projets AAPI (V2) ; comptes d'exploitation par procédé. |
| gênante | Les 80 liens et leurs coefficients n'ont pas été relus par un ingénieur procédés. | Relecture. |
| gênante | 21 statuts de produits de transformation restent « à vérifier » (production locale plausible, sans source en ligne). | Annuaires CNRC, salons professionnels, ou douane (V2). |
| mineure | Le sel arrive en vague 1 et à 99 % de robustesse : matière première nationale, peu capitalistique, faible enjeu (1,2 M USD d'importations). | Le lire comme une condition de la filière chlore, pas comme une priorité. |
| mineure | Le méthanol est sensible aux poids (41 % de présence dans le top 10) : sa marge aux prix mondiaux est faible (10 %), le gaz valant cher à l'export. | Normal : c'est un arbitrage gaz exporté contre gaz transformé. |
| mineure | Noms des pays fournisseurs en anglais (fichier BACI). | Table de traduction. |
| mineure | Note méthodologique d'environ 6 pages au lieu de 5. | Raccourcir si nécessaire. |
| à fournir | Prototype de référence. | L'interface sera ajustée dès réception. |

## Lecture critique des résultats

Scénario équilibré :

| Vague | Produits |
|---|---|
| 1 | propène, éthylène, sel, méthanol |
| 2 | polypropylène, deux polyéthylènes, styrène (700 M USD d'importations visées) |
| 3 | éthylène glycol, rubans adhésifs, deux polystyrènes |
| 4 | premiers produits de transformation |

Le cœur de la feuille de route (éthylène, propène, polyéthylènes, polypropylène) est robuste : 100 % des tirages. Il correspond aux projets existants : unité de polypropylène d'Arzew, vapocraqueur de Skikda en études.

Deux résultats nouveaux méritent l'attention :

1. **La structure tarifaire actuelle décourage la production de résines.** Le polypropylène est taxé à 5 % et son intrant à 15 %, d'où une protection effective de −22 % ; elle est de −39 % pour le PET et de −20 % pour le PVC. Lancer ces maillons sans revoir les droits sur leurs intrants reviendrait à les taxer.
2. **Le chlorure de vinyle a un DRC indicatif proche de 1 (0,96).** Sa valeur ajoutée aux prix mondiaux n'est que de 8 %. C'est le maillon le plus fragile de la chaîne du PVC ; sous l'exclusion DRC ≥ 1 avec un salaire ou un coût du capital un peu plus élevé, il bascule.

## Non vérifié

- Le rendu dans un lecteur d'écran.
- Les liens et coefficients techniques par un spécialiste.
- Les licences exactes du Growth Lab.
