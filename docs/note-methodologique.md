# Note méthodologique

**Outil d'aide à la décision sur les chaînes de valeur industrielles de l'Algérie. Filière pilote : pétrochimie → plasturgie.**

Version 1, novembre 2026. Données publiques uniquement.

## 1. Objet

L'outil répond à trois questions de politique commerciale et industrielle :

1. Quels produits importés laisser entrer, voire faciliter.
2. Quels produits produire localement, dans quel ordre, avec quel instrument.
3. Quelles entreprises algériennes sont les mieux placées pour chaque produit cible.

Il produit pour chaque scénario de réglage une feuille de route en vagues, une fiche par produit et une liste d'entreprises éligibles. Il ne remplace pas une étude de faisabilité : il sert à ordonner les questions et à rendre visibles les arbitrages. Il ne désigne aucune entreprise. Il ne recommande aucune restriction d'importation sans en chiffrer l'impact sur les utilisateurs algériens du produit.

La filière pilote compte 46 produits du Système harmonisé à six chiffres (HS6) en six étapes : matières premières (gaz, propane, produits raffinés, sel), intermédiaires de base, monomères, polymères et additifs, demi-produits, produits finis. Elle représente 1,99 milliard de dollars d'importations par an, 5 % des importations algériennes.

## 2. Données

**Commerce.** BACI (CEPII, version 202601, HS 2012), moyenne 2022-2024, en dollars courants. BACI réconcilie les déclarations de l'exportateur et de l'importateur ; pour l'Algérie, dont les déclarations publiées sont rares, les flux reposent largement sur ce que déclarent ses partenaires (données miroir).

**Complexité.** Growth Lab, Atlas of Economic Complexity (HS 2012, année 2024) : distance, gain d'opportunité et indice de complexité des produits (PCI). Ces indicateurs ne sont publiés qu'au niveau HS4 : tous les HS6 d'une même position reçoivent la même valeur.

**Droits de douane.** WITS-TRAINS (Banque mondiale), droit moyen simple appliqué par l'Algérie, 2023, pour les 46 produits.

**Taux de change.** Officiel : Banque mondiale, 131,61 DZD par dollar (moyenne 2025). Parallèle : aucune source officielle ; l'utilisateur le saisit.

**Graphe intrant → produit.** Aucun réseau produit-produit publié n'a été trouvé en accès libre. Les 58 liens sont saisis à la main d'après les procédés décrits dans les ouvrages de référence de la chimie industrielle et de la plasturgie, avec une justification par lien. Un lien est **critique** si la production est impossible ou non viable sans lui ; **secondaire** s'il s'agit d'un additif ou d'un intrant substituable.

**Production locale et entreprises.** Quinze sources publiques (sites d'entreprises, communiqués, presse spécialisée, mémoires universitaires) attestent ou démentent la production locale de 17 produits et décrivent 11 entreprises. Chaque attribution est citée.

**Statut des produits.**

| Statut | Règle |
|---|---|
| couvert | avantage comparatif révélé (RCA de Balassa) ≥ 1 |
| partiel | production locale attestée par une source publique, RCA < 1 |
| manquant | importations ≥ 1 M USD par an, pas de production attestée |
| absent | ni importé ni produit de façon significative |

Un statut que les sources ne tranchent pas est marqué « à vérifier ». Résultat : 5 couverts, 11 partiels, 23 manquants, 7 absents ; 14 statuts à vérifier.

**Qualité de chaque valeur.** Toute valeur porte une étiquette : *réelle* (source publique citée), *estimée* (calculée sur des sources citées et des hypothèses écrites), *démo* (valeur de démonstration, jamais présentée comme une donnée) ou *non disponible*. Une valeur manquante n'est jamais remplacée par un défaut. Sur les 506 valeurs des nœuds, 55 % sont réelles, 18 % estimées, 28 % non disponibles.

## 3. Critères

Chaque critère est une fiche (`criteria/<id>.yaml`) : famille, définition, formule, source, normalisation sur 100, sens, type, poids par défaut, limites. Le détail complet, avec la couverture nœud par nœud, est dans `docs/etape1.md`.

| Critère | Famille | Définition courte | Source | Normalisation | Poids |
|---|---|---|---|---|--:|
| Proximité des savoir-faire | faisabilité | 1 − distance au panier d'exportation actuel | Growth Lab 2024 (HS4) | min-max | 3 |
| Intrants critiques disponibles | faisabilité | part des intrants critiques couverts ou lancés avant | graphe + statuts | directe | 4 |
| Capacités disponibles | faisabilité | part des prérequis non marchands en place (partielle = 0,5 ; inconnue = 0) | 13 capacités sourcées | directe | 3 |
| Marché local face à l'échelle efficace | faisabilité | importations / médiane des exportations des pays avec RCA ≥ 1 | BACI | log min-max | 3 |
| Ressources naturelles | faisabilité | 100 si dérivé direct d'une ressource nationale, 50 par un intermédiaire, 0 sinon | jugement documenté | directe | 2 |
| Coût en ressources domestiques (DRC) | coût | coût des facteurs domestiques par dollar de valeur ajoutée aux prix mondiaux | **aucune source** | bornes 0-2, inversée | 4 |
| Investissement initial | coût | classe de capital de 1 à 5 | **aucune source** | bornes 1-5, inversée | 3 |
| Surcoût pour l'aval en cas de protection | coût | taux de protection simulé × importations | BACI, WITS | log min-max, inversée | 3 |
| Importations évitées nettes | valeur | importations moins intrants importés induits | BACI + graphe | log min-max | 4 |
| Complexité (PCI) | valeur | indice de complexité du produit | Growth Lab 2024 (HS4) | min-max | 3 |
| Gain d'opportunité | valeur | Complexity Outlook Gain | Growth Lab 2024 (HS4) | min-max | 2 |
| Effet d'entraînement | valeur | importations des produits en aval pas encore disponibles | graphe + BACI | log min-max | 3 |
| Potentiel d'export ZLECAf | valeur | importations des autres pays africains | BACI | log min-max | 2 |
| Emplois | valeur | emplois par million de dollars produit | **aucune source** | min-max | 2 |

**DRC et taux de change.** DRC = (coût des facteurs domestiques en dinars / taux de change) / valeur ajoutée aux prix mondiaux en dollars. En dessous de 1, produire coûte moins cher au pays qu'importer. Le choix du taux change le résultat du tout au tout : un même ratio de 150 dinars par dollar de valeur ajoutée donne un DRC de 1,14 au taux officiel et de 0,6 à un taux parallèle de 250. Le calcul est en place, mais aucune donnée publique ne permet de l'alimenter au niveau HS6 ; il ne tourne que sur des valeurs de démonstration, désactivées par défaut.

**Surcoût pour l'aval.** C'est le garde-fou du principe « pas de restriction sans chiffrage ». Le chiffre est une borne haute de court terme : toute la demande importée paierait le droit. La fiche liste les utilisateurs en aval dans la filière. Le vrai taux de protection effective et la répartition par entreprise exigent des coefficients d'intrants et des données de douane par entreprise (V2).

**Effet d'entraînement.** Somme des importations des descendants du produit dans le graphe, hors produits déjà disponibles. La centralité de distorsion de Liu (2019) n'est pas calculable en V1 : elle demande un tableau entrées-sorties national et des mesures de distorsion par secteur.

**Importations évitées nettes.** Importations × (1 − 0,6 × part des intrants critiques non disponibles). La part de 60 % des intrants dans la valeur est une hypothèse unique, réglable.

## 4. Score, contraintes et séquençage

**Score.** Moyenne pondérée des critères actifs, sur 100. Chaque critère est d'abord ramené sur 100 sur l'ensemble des produits de la filière, en inversant ceux pour lesquels une valeur basse est favorable. Un critère sans valeur pour un produit est retiré du calcul de ce produit et les poids restants sont renormalisés ; la fiche affiche la part du poids effectivement renseignée (couverture). L'utilisateur active chaque critère et règle son poids de 1 à 5. Quatre préréglages sont fournis :

| Préréglage | Logique | Poids les plus forts | Contraintes |
|---|---|---|---|
| Équilibrée | poids par défaut | intrants critiques, DRC, importations évitées | seuil 50 %, 4 projets par vague |
| Fruits faciles | faisable vite et à faible coût | faisabilité, investissement | seuil 100 %, exclusion DRC ≥ 1 |
| Souveraineté | réduire la facture et sécuriser l'amont | importations évitées, entraînement, ressources | seuil 50 %, 3 projets par vague |
| Montée en gamme | produits complexes et exportables | complexité, gain d'opportunité, export ZLECAf | seuil 50 %, 3 projets par vague |

Toute modification fait passer en scénario « personnalisé » ; revenir aux valeurs du préréglage lui rend son nom.

**Contraintes.** Ce sont des filtres, distincts du score : un produit filtré ne peut pas être sauvé par un bon score. Taux de change du DRC ; exclusion des produits de DRC ≥ 1 ; inclusion ou non des produits déjà fabriqués en partie ; seuil d'intrants critiques locaux exigé avant lancement (0, 50 ou 100 %) ; nombre de projets par vague ; filtre optionnel d'exposition à l'Accord d'association avec l'UE (part de l'UE dans les importations ≥ 50 %).

**Séquençage.** À chaque vague, sont éligibles les produits dont la part d'intrants critiques disponibles (couverts, ou lancés lors d'une vague antérieure) atteint le seuil. Ils sont classés par score **recalculé avec l'état de la chaîne à ce moment**, puis les N premiers sont lancés. Un produit lancé en vague k ne devient disponible pour ses clients qu'à la vague k + 1. Les égalités se départagent par les importations, puis par le code. Les produits restants sont « bloqués », avec l'intrant bloquant et sa raison : exclu par une contrainte, partiel non inclus, non planifié (lui-même bloqué, avec la cause première), ou intrant hors filière.

*Exemple.* Chaîne A → B → C, A couvert, seuil 100 %, un projet par vague. En vague 1, seul B est éligible (son intrant A est disponible ; celui de C ne l'est pas). En vague 2, C devient éligible ; son score passe de 25 à 75 parce que son critère « intrants critiques disponibles » passe de 0 à 100. Si B est exclu (DRC ≥ 1), C est bloqué par B, raison « exclu ». Ces cas, et quatre autres, sont des tests automatisés du moteur.

**Instruments.** Pour chaque produit planifié, l'outil propose : facilitation de l'importation des intrants critiques encore importés au lancement, mise en place des capacités manquantes, incitation à l'investissement ou à l'extension. La protection temporaire est évaluée, et présentée comme recommandable seulement si son surcoût pour l'aval est chiffré. Pour les produits non planifiés, l'avis est « laisser entrer » ; pour les intrants nécessaires à un maillon lancé avant eux, « faciliter ».

**Entreprises.** Score de proximité de 0 à 100, décomposé en raisons : fabrique déjà le produit (100) ; projet annoncé (+50) ; fabrique un intrant du produit ou un produit qui l'utilise (+30) ; importe le produit comme intrant (+30) ; fabrique un produit de la même position HS4 (+25) ; exporte déjà (+10). Le résultat est une liste classée, avec ses raisons et ce qui reste à vérifier.

## 5. Robustesse et comparaison

La comparaison met deux scénarios côte à côte : rangs reliés par des lignes, corrélation de rang de Spearman, produits communs au top 10, réglages qui diffèrent.

La robustesse tire au hasard les poids autour du scénario choisi (perturbation multiplicative bornée à [1, 5], générateur à graine, donc reproductible) et refait la feuille de route complète à chaque tirage. Pour chaque produit, elle donne la part des tirages où il reste dans le top N, sa vague médiane et l'intervalle de son rang. Sur 1 000 tirages autour du scénario équilibré, l'éthylène, le propène, les deux polyéthylènes et le polypropylène restent dans le top 10 dans 100 % des cas, le méthanol dans 99 %, le styrène dans 85 %. Le PET n'y figure que dans 37 % des tirages.

Ce calcul mesure la sensibilité aux poids, pas la fiabilité des données : un classement robuste aux poids peut reposer sur une donnée fausse.

## 6. Limites

- **Production intérieure invisible.** Les données miroir ne voient que les exportations. Une production vendue en Algérie n'apparaît que si une source qualitative l'atteste ; les statuts « partiel » dépendent donc de la visibilité en ligne des producteurs.
- **RCA et hydrocarbures.** Les hydrocarbures écrasent le RCA algérien. Hors chapitre 27, cinq produits supplémentaires dépassent 1. La définition retenue change la couverture de départ.
- **Agrégation HS6 et HS4.** Un HS6 regroupe plusieurs produits ; le 392690 (autres ouvrages) est hétérogène. Les indicateurs du Growth Lab sont au niveau HS4.
- **Graphe saisi à la main.** Les 58 liens sont à faire relire par un ingénieur procédés ; un lien manquant ou superflu change le séquençage.
- **Trois critères sans donnée.** DRC, investissement et emplois n'ont pas de source publique au niveau HS6. Leur absence n'est pas neutre : ce sont précisément les critères qui pénaliseraient les grands complexes amont, très capitalistiques. Les vagues actuelles favorisent donc l'amont (éthylène, propène, polymères) plus qu'elles ne le feraient avec des coûts renseignés, et sous-classent la transformation, déjà présente et peu coûteuse.
- **Échelle minimale efficace approximative.** Approchée par la médiane des exportations des pays compétitifs, faute de données d'ingénierie.
- **Taux parallèle non officiel**, saisi par l'utilisateur.
- **Biais de visibilité des entreprises.** Onze entreprises recensées, toutes visibles en ligne ; les PME de la transformation sont sous-représentées. La capacité financière n'est connue pour aucune.
- **Score additif.** Une moyenne pondérée suppose qu'un bon critère compense un mauvais. Les contraintes servent à fixer ce qui ne se compense pas.
- **Proxy juridique.** L'exposition à l'Accord d'association est approchée par la part de l'UE dans les importations, non par une analyse juridique.
- **Portée.** Les résultats valent pour la filière pilote ; les normalisations min-max sont relatives aux 46 produits.

## 7. Vers la V2

Les schémas des données administratives sont prêts (`pipeline/schemas/v2_*.schema.json`) :

| Source | Ce qu'elle corrige |
|---|---|
| Déclarations en douane DGD (entreprise × HS10 × origine) | importations exactes ; portefeuille réel d'intrants par entreprise ; répartition du surcoût aval par utilisateur ; liens intrant → produit observés |
| Programmes prévisionnels d'importation | demande anticipée par produit |
| CNRC | univers complet des entreprises et de leurs activités |
| DGI | capacité financière, par tranches |
| CNAS | emplois réels par entreprise et par branche |
| AAPI | projets déclarés et montants d'investissement ; produits déjà en cours de lancement |

Ces données sont confidentielles : leur branchement suppose une convention, une règle de secret statistique et un affichage agrégé (prompt 17).

## Références

- Gaulier G., Zignago S. (2010), *BACI: International Trade Database at the Product-Level*, CEPII Working Paper 2010-23.
- Growth Lab at Harvard University, *International Trade Data (HS, 12)*, Harvard Dataverse, doi:10.7910/DVN/YAVJDF.
- Hausmann R., Hidalgo C. et al. (2014), *The Atlas of Economic Complexity*, MIT Press.
- Balassa B. (1965), « Trade Liberalisation and Revealed Comparative Advantage », *The Manchester School*, 33(2).
- Bruno M. (1972), « Domestic Resource Costs and Effective Protection: Clarification and Synthesis », *Journal of Political Economy*, 80(1).
- Liu E. (2019), « Industrial Policies in Production Networks », *Quarterly Journal of Economics*, 134(4).
- Banque mondiale, WITS-TRAINS ; indicateur PA.NUS.FCRF.
- Weissermel K., Arpe H.-J. (2003), *Industrial Organic Chemistry*, 4e éd., Wiley-VCH.

Les sources sur la production locale et les entreprises (S1 à S15) sont listées dans `data/manual/sources.csv`.
