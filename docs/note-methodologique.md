# Note méthodologique

**Outil d'aide à la décision sur les chaînes de valeur industrielles de l'Algérie. Filière pilote : pétrochimie → plasturgie.**

Version 1.1, novembre 2026. Données publiques uniquement.

## 1. Objet

L'outil répond à trois questions de politique commerciale et industrielle :

1. Quels produits importés laisser entrer, voire faciliter.
2. Quels produits produire localement, dans quel ordre, avec quel instrument.
3. Quelles entreprises algériennes sont les mieux placées pour chaque produit cible.

Il produit pour chaque scénario de réglage une feuille de route en vagues, une fiche par produit et une liste d'entreprises éligibles. Il ne remplace pas une étude de faisabilité : il sert à ordonner les questions et à rendre visibles les arbitrages. Il ne désigne aucune entreprise. Il ne recommande aucune restriction d'importation sans en chiffrer l'impact sur les utilisateurs algériens du produit.

L'outil couvre vingt-trois filières et 1 182 produits du Système harmonisé à six chiffres (HS6), soit 34,5 milliards de dollars d'importations par an, 86 % des importations algériennes.
- **Filière pilote :** la pétrochimie et plasturgie (60 produits en six étapes, 2,25 milliards de dollars). Son graphe est saisi à la main et chaque lien est sourcé.
- **Vingt-deux autres filières :** céréales, lait, oléagineux et sucre, sidérurgie, aluminium et cuivre, matériaux de construction, papier, pharmacie, textile, électrique, automobile, engrais, machines et équipements, viandes et poisson, fruits et légumes, café et boissons, chimie, savons et cosmétiques, caoutchouc, bois et meubles, électronique, instruments. Leur graphe est construit automatiquement à partir de données publiques (section 2) ; c'est un premier jet à faire valider par des experts.

## 2. Données

**Commerce.** BACI (CEPII, version 202601, HS 2012). Niveaux : moyenne 2022-2024. Séries annuelles : 2012-2024. Prix unitaires mondiaux (dollars par tonne) : moyenne 2015-2024, pour ne pas dépendre du pic des prix du gaz de 2022. BACI réconcilie les déclarations des deux pays ; pour l'Algérie, les flux reposent largement sur ce que déclarent ses partenaires (données miroir).

**Complexité et proximité.** Recalculées au niveau HS6 sur BACI 2022-2024 avec la méthode standard (Hidalgo et Hausmann, 2009) : 5 062 produits et les pays exportant plus d'un milliard de dollars par an. Le Growth Lab ne publie ces indicateurs qu'au niveau HS4 ; ses valeurs servent de contrôle. Agrégées au niveau HS4, nos valeurs étaient corrélées à celles du Growth Lab à 0,87 pour la complexité, 0,88 pour la proximité et 0,84 pour le gain d'opportunité. (Cette comparaison est omise depuis décembre 2026 : la copie du Growth Lab sur Harvard Dataverse renvoie vers une page de maintenance.)

**Structure de coût des branches.** Eurostat, statistiques structurelles d'entreprises (sbs_ovw_act), Union européenne à 27, 2022, au niveau des branches NACE à quatre chiffres (13 branches). Chaque produit est rattaché à sa branche (`data/manual/hs_nace.csv`). Deux cellules confidentielles sont complétées par différence entre la branche parente et les branches sœurs publiées, ou par la branche parente.

**Salaire.** Office national des statistiques, enquête 2022 : salaire net moyen de 43 500 DZD par mois.

**Droits de douane.** WITS-TRAINS (Banque mondiale), droit moyen simple appliqué par l'Algérie en 2023, obtenu par une requête groupée ; 96 % des produits sont couverts (les codes HS 2012 disparus de la nomenclature déclarée en 2023 restent sans droit).

**Taux de change.** Officiel : Banque mondiale, 131,61 DZD par dollar (moyenne 2025). Parallèle : aucune source officielle ; l'utilisateur le saisit.

**Graphe intrant → produit, filières automatiques.** Les tableaux entrées-sorties détaillés des États-Unis (BEA, 2017, 402 produits) disent quelles branches fournissent chaque branche, et dans quelle proportion. À l'intérieur de chaque branche fournisseuse, on retient les HS6 les plus échangés dont l'intitulé est proche de celui du produit. Seuls les biens intermédiaires (classification BEC de l'ONU) peuvent être des intrants. Les cycles sont supprimés à l'aide de l'indice d'éloignement de la demande finale (Antràs et al., 2012). Chaque produit garde au plus trois intrants critiques et deux secondaires. Validé sur la plasturgie : le réseau automatique retrouve 52 % des liens critiques saisis à la main. Méthode détaillée dans `docs/reseau.md`. Les intitulés français viennent de la nomenclature combinée d'Eurostat ; la branche NACE, de la chaîne HS → CPC → CITI de l'ONU, au niveau du groupe.

**Graphe intrant → produit, plasturgie, et coefficients techniques.** Trois réseaux produit-produit publiés ont été examinés. Celui d'O'Clery et al. (2025) est construit au niveau HS4 à partir de transactions d'entreprises britanniques sous licence, non accessibles aux chercheurs extérieurs. Celui de Fessina et al. (2025) repose sur les données confidentielles des entreprises italiennes (ISTAT). Celui de Karbevska et Hidalgo (2025) est construit sur des données régionales payantes. Aucun n'est téléchargeable. Les 80 liens sont donc saisis à la main d'après les procédés industriels, avec une justification par lien. Un lien est **critique** si la production est impossible sans lui, **secondaire** s'il s'agit d'un additif ou d'un intrant substituable. Chaque lien critique porte un coefficient technique en tonnes d'intrant par tonne de produit : stœchiométrie pour la chimie, pertes de 3 % pour la transformation, et prise en compte de la base commerciale (le formaldéhyde se vend en solution à 37 %).

**Production locale et entreprises.** Vingt-trois sources publiques (rapport annuel de Sonatrach, ministère des Hydrocarbures, presse, entreprises, mémoires) attestent ou démentent la production locale de 20 produits et décrivent 13 entreprises. Chaque attribution est citée.

**Statut des produits.**

| Statut | Règle | Nombre |
|---|---|--:|
| couvert | avantage comparatif révélé (RCA de Balassa) ≥ 1 | 5 |
| partiel | production locale attestée par une source publique, RCA < 1 | 13 |
| manquant | importations ≥ 1 M USD par an, pas de production attestée | 35 |
| absent | ni importé ni produit de façon significative | 7 |

Le PEHD est partiel (34 198 t produites au CP2K de Skikda en 2024, d'après le rapport annuel de Sonatrach). Le PET l'est aussi, pour du PET recyclé ; aucune résine vierge n'est produite. L'éthylène est manquant : celui du CP2K est importé. 21 statuts restent « à vérifier », tous des produits de transformation sans source en ligne, où une production locale est plausible.

**Qualité de chaque valeur.** Toute valeur porte une étiquette : *réelle* (source publique citée), *estimée* (calculée sur des sources citées et des hypothèses écrites), *démo* ou *non disponible*. Une valeur manquante n'est jamais remplacée par un défaut. Sur les 660 valeurs des nœuds, 55 % sont réelles, 45 % estimées et 4 manquent (le marché local du gaz et du propène, faute d'importations ; l'investissement initial pour ces deux mêmes produits). Aucune valeur de démonstration n'est utilisée.

## 3. Critères

Chaque critère est une fiche (`criteria/<id>.yaml`) : famille, définition, formule, source, normalisation sur 100, sens, type, poids par défaut, limites. Le détail par produit est dans `docs/etape1.md`.

| Critère | Famille | Définition courte | Source | Normalisation | Poids |
|---|---|---|---|---|--:|
| Proximité des savoir-faire | faisabilité | densité : proximité du produit aux exportations actuelles | BACI, calcul HS6 | min-max | 3 |
| Intrants critiques disponibles | faisabilité | part des intrants critiques couverts ou lancés avant | graphe + statuts | directe | 4 |
| Capacités disponibles | faisabilité | part des prérequis non marchands en place (partielle = 0,5 ; inconnue = 0) | 13 capacités sourcées | directe | 3 |
| Marché local face à l'échelle efficace | faisabilité | importations / médiane des exportations des pays avec RCA ≥ 1 | BACI | log min-max | 3 |
| Ressources naturelles | faisabilité | 100 si dérivé direct d'une ressource nationale, 50 par un intermédiaire, 0 sinon | jugement documenté | directe | 2 |
| Coût en ressources domestiques (DRC) | coût | ressources nationales dépensées par dollar d'importation économisé | Eurostat, ONS, BACI | bornes 0-2, inversée | 4 |
| Investissement initial | coût | capital de l'entreprise type de la branche | Eurostat | log min-max, inversée | 3 |
| Surcoût pour l'aval en cas de protection | coût | taux de protection simulé × importations | BACI, WITS | log min-max, inversée | 3 |
| Importations évitées nettes | valeur | importations moins intrants importés induits | BACI + graphe | log min-max | 4 |
| Complexité (PCI) | valeur | indice de complexité du produit | BACI, calcul HS6 | min-max | 3 |
| Gain d'opportunité | valeur | rapprochement vers des produits complexes non exportés | BACI, calcul HS6 | min-max | 2 |
| Effet d'entraînement | valeur | importations des produits en aval pas encore disponibles | graphe + BACI | log min-max | 3 |
| Potentiel d'export ZLECAf | valeur | importations des autres pays africains | BACI | log min-max | 2 |
| Emplois | valeur | emplois par million de dollars produit | Eurostat | min-max | 2 |
| Probabilité de réussite | faisabilité | probabilité d'exporter avec avantage comparatif d'ici dix ans, selon la proximité et les intrants critiques disponibles | BACI 2012-2024, 149 pays | min-max | 4 |
| Gain espéré en aval | valeur | hausse de probabilité des clients directs × leurs importations | modèle ci-dessus, BACI | log min-max | 3 |

**DRC indicatif.** DRC = (travail en dinars / taux de change + charge du capital en dollars) / valeur ajoutée aux prix mondiaux, le tout par dollar de production.
- *Travail* : emplois par dollar produit dans la branche européenne × coût salarial algérien (salaire net ONS × 12 × 1,5 pour les charges).
- *Capital* : capital par dollar produit (investissement annuel / production, divisé par un taux de dépréciation de 7 %) × (coût du capital de 8 % + dépréciation de 7 %). Les équipements étant importés, cette charge est en dollars.
- *Valeur ajoutée aux prix mondiaux* : 1 − Σ coefficient × prix mondial de l'intrant / prix mondial du produit. Pour une matière première, ou quand un coefficient manque, on prend la part de la branche européenne.

L'énergie et les intrants sont valorisés à leur prix mondial, comme le veut la méthode : le gaz cédé à prix intérieur n'abaisse pas le DRC, parce qu'il pourrait être exporté. Le taux de change ne joue que sur le travail. Aux salaires algériens, celui-ci est faible : le DRC est surtout porté par le capital et par la marge aux prix mondiaux. Il se situe entre 0,1 et 0,8 pour presque tous les maillons. Il approche 1 pour le chlorure de vinyle (0,96), dont la valeur ajoutée aux prix mondiaux n'est que de 8 %. Les paramètres se règlent dans `config/projet.yaml`.

**Probabilité de réussite et gain espéré en aval.** Pour chaque couple (pays, produit) sans avantage comparatif en 2012, on observe si le pays exporte le produit avec avantage comparatif en 2022-2024. C'est le cas dans 4,7 % des 153 000 cas observés sur 149 pays. Une régression logistique relie cette issue à deux variables : la proximité du produit avec le panier d'exportation de 2012, et la part de ses intrants critiques (réseau de l'outil) que le pays produisait déjà. La lecture est bayésienne : la proximité donne la cote a priori, et chaque intrant critique déjà produit la multiplie. Quand tous les intrants critiques sont produits, la cote est multipliée par environ 2,4. Sur des pays mis de côté, le modèle distingue réussites et échecs avec une AUC de 0,75. Les intrants n'ajoutent qu'un peu de pouvoir prédictif, la proximité en portant déjà une partie. Pour l'Algérie, la probabilité est recalculée à chaque vague : un intrant lancé plus tôt la fait monter. La fiche du produit la situe parmi les probabilités qu'auraient les produits que l'Algérie fabrique déjà. Le gain espéré en aval additionne, pour chaque client direct du produit, la hausse de sa probabilité de réussite multipliée par ses importations.

**Taux de protection effective.** La fiche de chaque produit donne le taux de protection effective actuel (formule de Corden), calculé avec les droits WITS et les parts des intrants dans la valeur : (t produit − Σ a × t intrant) / (1 − Σ a). Résultat notable : la structure tarifaire actuelle **pénalise** la production locale des résines. Le polypropylène (droit de 5 %) dont l'intrant, le propène, paie 15 %, a une protection effective de −22 % ; le PVC −20 %, le PET −39 %. Les polyéthylènes sont à 5 %, comme l'éthylène. À l'inverse, les demi-produits et produits finis sont protégés de 20 à 52 % (sauf les compounds de PVC, à 5 %).

**Surcoût pour l'aval.** C'est le garde-fou du principe « pas de restriction sans chiffrage ». Le chiffre est une borne haute de court terme : toute la demande importée paierait le droit simulé. La fiche liste les utilisateurs en aval et le taux de protection effective actuel. La répartition par entreprise exige les déclarations en douane (V2).

**Effet d'entraînement.** Somme des importations des descendants du produit dans le graphe, hors produits déjà disponibles. La centralité de distorsion de Liu (2019) n'est pas calculable en V1 : elle demande un tableau entrées-sorties national et des mesures de distorsion par secteur.

**Importations évitées nettes.** Importations × (1 − 0,6 × part des intrants critiques non disponibles). La part de 60 % est une hypothèse unique, réglable.

## 4. Score, contraintes et séquençage

**Score.** Moyenne pondérée des critères actifs, sur 100. Chaque critère est d'abord ramené sur 100 sur l'ensemble des produits de la filière, en inversant ceux pour lesquels une valeur basse est favorable. Un critère sans valeur pour un produit est retiré du calcul de ce produit et les poids restants sont renormalisés ; la fiche affiche la part du poids renseignée. L'utilisateur active chaque critère et règle son poids de 1 à 5.

| Préréglage | Logique | Poids les plus forts | Contraintes |
|---|---|---|---|
| Équilibrée | poids par défaut | intrants critiques, DRC, importations évitées | seuil 50 %, 4 projets par vague |
| Fruits faciles | faisable vite et à faible coût | faisabilité, investissement | seuil 100 %, exclusion DRC ≥ 1 |
| Souveraineté | réduire la facture et sécuriser l'amont | importations évitées, entraînement, ressources | seuil 50 %, 3 projets par vague |
| Montée en gamme | produits complexes et exportables | complexité, gain d'opportunité, export ZLECAf | seuil 50 %, 3 projets par vague |

Tous les produits importés de chaque filière sont scorés ; un filtre de l'interface choisit combien en afficher (30, 60, 100, 200 ou tous), classés par score ou par importations, sans changer le calcul. Toute modification fait passer en scénario « personnalisé » ; revenir aux valeurs du préréglage lui rend son nom.

**Contraintes.** Ce sont des filtres, distincts du score. Elles portent sur :
- le taux de change du DRC ;
- l'exclusion des produits de DRC ≥ 1 ;
- l'inclusion ou non des produits déjà fabriqués en partie ;
- le seuil d'intrants critiques locaux exigé avant lancement (0, 50 ou 100 %) ;
- le traitement des intrants hors filière : par défaut, ils restent importés et ne bloquent pas le lancement ; en option, ils bloquent ;
- le nombre de projets par vague ;
- un filtre optionnel d'exposition à l'Accord d'association avec l'UE (part de l'UE dans les importations ≥ 50 %).

**Séquençage.** À chaque vague, sont éligibles les produits dont la part d'intrants critiques disponibles (couverts, ou lancés lors d'une vague antérieure) atteint le seuil. Ils sont classés par score **recalculé avec l'état de la chaîne à ce moment**, puis les N premiers sont lancés. Un produit lancé en vague k ne devient disponible qu'à la vague k + 1. Les égalités se départagent par les importations, puis par le code. Les produits restants sont « bloqués », avec l'intrant bloquant et sa raison : exclu, partiel non inclus, non planifié (avec la cause première), ou intrant hors filière.

*Exemple.* Chaîne A → B → C, A couvert, seuil 100 %, un projet par vague. En vague 1, seul B est éligible. En vague 2, C le devient ; son score passe de 25 à 75 parce que son critère « intrants critiques disponibles » passe de 0 à 100. Si B est exclu (DRC ≥ 1), C est bloqué par B, raison « exclu ». Ces cas et quatre autres sont des tests automatisés du moteur.

**Instruments.** Pour chaque produit planifié, l'outil propose :
- la facilitation de l'importation des intrants critiques encore importés au lancement ;
- la mise en place des capacités manquantes ;
- une incitation à l'investissement ou à l'extension.

La protection temporaire est évaluée ; elle n'est présentée comme recommandable que si son surcoût pour l'aval est chiffré. Pour les produits non planifiés, l'avis est « laisser entrer » ; pour les intrants nécessaires à un maillon lancé avant eux, « faciliter ».

**Entreprises.** Score de proximité de 0 à 100, décomposé en raisons :

| Situation de l'entreprise | Points |
|---|--:|
| fabrique déjà le produit | 100 |
| projet annoncé sur le produit | +50 |
| fabrique un intrant du produit, ou un produit qui l'utilise | +30 |
| importe le produit comme intrant | +30 |
| fabrique un produit de la même position HS4 | +25 |
| exporte déjà | +10 |

Le résultat est une liste classée, avec ses raisons et ce qui reste à vérifier.

## 5. Robustesse et comparaison

La comparaison met deux scénarios côte à côte : rangs reliés par des lignes, corrélation de rang de Spearman, produits communs au top 10, réglages qui diffèrent.

La robustesse tire au hasard les poids autour du scénario choisi (perturbation multiplicative bornée à [1, 5], générateur à graine) et refait la feuille de route complète à chaque tirage. Sur 1 000 tirages autour du scénario équilibré :
- l'éthylène, le propène, les deux polyéthylènes et le polypropylène restent dans le top 10 dans 100 % des cas, le sel dans 99 %, le styrène dans 94 % ;
- l'éthylène glycol (74 %) et les rubans adhésifs (64 %) sont sensibles aux poids ;
- le méthanol (41 %) l'est fortement.

Ce calcul mesure la sensibilité aux poids, pas la fiabilité des données.

## 6. Limites

- **Production intérieure invisible.** Les données miroir ne voient que les exportations ; les statuts « partiel » dépendent de la visibilité en ligne des producteurs. 21 statuts de produits de transformation restent à vérifier.
- **RCA et hydrocarbures.** Les hydrocarbures écrasent le RCA algérien ; hors chapitre 27, cinq produits supplémentaires dépassent 1.
- **Agrégation HS6.** Un HS6 regroupe plusieurs produits ; le 392690 (autres ouvrages) est hétérogène. En HS 2012, le PE linéaire basse densité est inclus dans le 390110.
- **Graphe saisi à la main.** Les 80 liens de la plasturgie et leurs coefficients sont à faire relire par un ingénieur procédés.
- **Réseaux automatiques.** Ils reposent sur la technologie américaine de 2017 et retrouvent la moitié des liens critiques d'un graphe expert. Hors plasturgie, les statuts sont calculés sans recherche de sources, et ni les capacités ni les entreprises ne sont recensées.
- **Coûts européens.** Emplois, investissement et DRC reposent sur la technologie européenne et ne valent qu'au niveau de la branche : tous les produits d'une branche partagent la même intensité en travail et en capital. Le DRC est indicatif. Il ignore les coûts propres à l'Algérie (logistique, financement, délais de construction) et suppose la productivité européenne.
- **Prix mondiaux.** Les prix unitaires de BACI mêlent des qualités différentes ; la valeur ajoutée aux prix mondiaux est sensible à la période (2015-2024 retenue).
- **Échelle minimale efficace approximative.** Approchée par la médiane des exportations des pays compétitifs.
- **Taux parallèle non officiel**, saisi par l'utilisateur.
- **Biais de visibilité des entreprises.** Treize entreprises recensées, toutes visibles en ligne ; la capacité financière n'est connue pour aucune.
- **Score additif.** Une moyenne pondérée suppose qu'un bon critère compense un mauvais ; les contraintes fixent ce qui ne se compense pas.
- **Proxy juridique.** L'exposition à l'Accord d'association est approchée par la part de l'UE dans les importations.
- **Portée.** Les normalisations sont relatives aux produits de chaque filière : un score de 60 dans une filière n'est pas comparable à un score de 60 dans une autre.

## 7. Vers la V2

Les schémas des données administratives sont prêts (`pipeline/schemas/v2_*.schema.json`).

| Source | Ce qu'elle corrige |
|---|---|
| Déclarations en douane DGD | importations exactes ; portefeuille réel d'intrants par entreprise ; répartition du surcoût aval ; liens intrant → produit observés |
| Programmes prévisionnels d'importation | demande anticipée par produit |
| CNRC | univers complet des entreprises |
| DGI | capacité financière, par tranches |
| CNAS | emplois réels par branche : remplace l'estimation européenne |
| AAPI | montants d'investissement réels : remplace l'estimation européenne ; produits déjà en cours de lancement |

## Références

- Gaulier G., Zignago S. (2010), *BACI: International Trade Database at the Product-Level*, CEPII Working Paper 2010-23.
- Hidalgo C., Hausmann R. (2009), « The building blocks of economic complexity », *PNAS*, 106(26).
- Hausmann R., Hidalgo C. et al. (2014), *The Atlas of Economic Complexity*, MIT Press ; Growth Lab, *International Trade Data (HS, 12)*, doi:10.7910/DVN/YAVJDF.
- Balassa B. (1965), « Trade Liberalisation and Revealed Comparative Advantage », *The Manchester School*, 33(2).
- Bruno M. (1972), « Domestic Resource Costs and Effective Protection: Clarification and Synthesis », *Journal of Political Economy*, 80(1).
- Corden W. M. (1966), « The Structure of a Tariff System and the Effective Protective Rate », *Journal of Political Economy*, 74(3).
- Liu E. (2019), « Industrial Policies in Production Networks », *Quarterly Journal of Economics*, 134(4).
- O'Clery N. et al. (2025), « Deciphering the global production network from cross-border firm transactions », arXiv:2508.12315.
- Fessina M., Tacchella A., Zaccaria A. (2025), « Product-level value chains from firm data », arXiv:2505.01133.
- Karbevska L., Hidalgo C. A. (2025), « Mapping global value chains at the product level », *EPJ Data Science*, 14:21.
- BEA, tableaux entrées-sorties détaillés 2017 ; US Census, table HS → NAICS 2016 ; ONU, correspondances HS 2012 → CPC 2.1 → CITI rév. 4 et HS 2012 → BEC.
- Eurostat, *Structural business statistics*, sbs_ovw_act ; Banque mondiale, WITS-TRAINS et PA.NUS.FCRF ; ONS, enquête sur les salaires 2022.

Les sources sur la production locale et les entreprises (S1 à S23) sont dans `data/manual/sources.csv`.
