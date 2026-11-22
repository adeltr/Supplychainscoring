# Recette de la version 1

Contrôles faits le 22 novembre 2026 sur la branche `claude/ecstatic-ramanujan-ahaltw`.

## Résultats

| Contrôle | Résultat | Preuve |
|---|---|---|
| Tests du pipeline | 20 passent | `python3 -m pytest pipeline/tests` |
| Tests du moteur | 39 passent, dont les 7 cas de la chaîne A → B → C | `npm test` |
| Test de bout en bout | passe : nœuds, arêtes, vagues et blocages affichés = moteur ; passage en personnalisé et retour ; bandeau démo ; comparaison A = A ; robustesse reproductible ; aucune erreur de console ; pas de débordement à 400 px | `node web/tests/e2e.mjs` ; captures dans `docs/captures/` |
| Reproductibilité | deux exécutions du pipeline donnent des sorties identiques | `diff -r` sur `data/out/` |
| P1 : pas de restriction sans chiffrage | la protection n'est recommandable que si le surcoût aval est calculé (test « protection : refusée sans impact aval chiffré ») ; la vue « Que faire des importations » ne propose que « faciliter » ou « laisser entrer » | `engine/tests/sequence.test.js` |
| P2 : chaque maillon avec ses intrants | trois critères calculés dépendent de l'état de la chaîne ; le score est recalculé à chaque vague | test « score au lancement différent du score aujourd'hui » |
| P3 : pas de désignation | aucune formulation désignant une entreprise dans `web/` ; titre imposé « liste indicative, non une désignation » | recherche textuelle ; test e2e |
| P4 : pas de donnée inventée | aucune valeur `demo` dans `data/out/` ; chaque valeur porte sa qualité (validé par schéma) ; une valeur manquante s'affiche « non disponible », jamais 0 | `test_sorties_valides_et_tracees` |
| Extensibilité | un critère ajouté par fichier seul apparaît dans le pipeline et dans le moteur | `test_ajout_d_un_critere_sans_toucher_au_code`, test « extensibilité » du moteur ; l'interface génère ses réglages depuis `criteria.json` |
| Cas limites | N supérieur au nombre de nœuds : 5 vagues ; tous les critères désactivés : aucun score, ordre par importations, aucune erreur ; seuil 100 % : deux maillons bloqués par le plastifiant importé | script de contrôle |
| Performance | séquençage complet : 3,5 ms ; 1 000 tirages Monte Carlo : 2,4 s, exécutés par tranches sans geler l'interface | mesure |

## Anomalies

| Gravité | Anomalie | Suite |
|---|---|---|
| gênante | Trois critères (DRC, investissement, emplois) n'ont aucune donnée réelle. Leur absence favorise les grands complexes amont, qu'ils pénaliseraient. | Chercher des comptes d'exploitation de référence par procédé, ou attendre l'AAPI (V2). |
| gênante | Les 58 liens intrant → produit sont saisis à la main et les ouvrages cités n'ont pas été relus en ligne. | Relecture par un ingénieur procédés. |
| gênante | 14 statuts sont « à vérifier », dont l'éthylène, le PEHD et le PET, qui sont en tête de la feuille de route. | Vérifier l'état des unités de Skikda (CP2K) et l'origine des 15 M USD d'exportations de PET. |
| mineure | Quand tous les critères sont désactivés, l'outil produit encore une feuille de route ordonnée par les importations. | Afficher un message invitant à activer un critère. |
| mineure | Les noms des pays fournisseurs sont en anglais (fichier BACI). | Table de traduction. |
| mineure | Le prototype de référence n'a jamais été fourni : l'interface suit le cahier des charges, pas le prototype. | Ajuster dès réception du prototype. |

## Lecture critique des résultats

Dans le scénario équilibré, les premières vagues sont l'amont pétrochimique (propène, éthylène, méthanol), puis les polyéthylènes et le polypropylène, qui représentent à eux seuls 700 M USD d'importations par an. Ce résultat est cohérent avec la facture d'importation et avec les projets existants (unité de polypropylène d'Arzew, vapocraqueur de Skikda à l'étude). Il est robuste aux poids : ces cinq produits restent dans le top 10 dans 100 % des tirages.

Trois points appellent une lecture prudente :

1. Le propène arrive premier avec des importations nulles : il ne vaut que par ce qu'il débloque (polypropylène). C'est le comportement voulu de l'effet d'entraînement, mais il faut le lire comme « condition du polypropylène » et non comme un projet autonome.
2. Le sel monte en vague 1 parce qu'il est une matière première avec ressource nationale et presque sans coût calculé. Son enjeu réel est faible (1,2 M USD).
3. La transformation (films, tubes, emballages), déjà présente et peu capitalistique, arrive en fin de feuille de route. C'est en partie un artefact du manque de données de coût : avec le DRC et l'investissement renseignés, elle remonterait probablement. Le préréglage « fruits faciles » avec valeurs de démonstration montre cet effet, à titre d'illustration seulement.

## Non vérifié

- Le rendu dans un lecteur d'écran.
- L'exactitude des liens intrant → produit par un spécialiste.
- Les licences exactes du Growth Lab (indiquées « à vérifier » dans les fiches).
