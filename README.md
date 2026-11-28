# Investor Lab

Application pédagogique mobile de suivi et de simulation financière, pensée pour découvrir les notions liées à la BRVM et à l'UMOA.

## Fonctionnalités actuelles

- Tableau de bord et portefeuille virtuel avec capital initial de démonstration de 1 000 FCFA.
- Simulations d'achats et de ventes virtuels.
- Carnet d'observations de marché avec symbole, prix, date et source saisie.
- Fiches fondamentales d'entreprises : chiffre d'affaires, résultat net, capitaux propres, dette, nombre d'actions, dividende et exercice.
- Ratios indicatifs calculés : marge nette, ROE, dette/capitaux propres, bénéfice par action, PER et rendement du dividende.
- Comparaison de deux fiches d'entreprise.
- Veille économique et financière : publications BCEAO, actualités BRVM, actualités d'entreprises et facteurs macroéconomiques.
- Carnet personnel de veille avec catégorie, date, source, titre et résumé.
- Calculateur de capitalisation et estimateur simplifié de coupon obligataire.
- Journal et sauvegarde locale JSON.
- Base PWA : manifeste et service worker.

## Utilisation

Ouvrir `index.html` depuis un hébergement HTTPS (par exemple GitHub Pages après activation). Les données saisies sont conservées dans le stockage local du navigateur. Utiliser régulièrement l'export JSON pour sauvegarder.

## Limites importantes

- Aucun cours BRVM automatique ou flux de données externe n'est connecté.
- Les informations de marché et financières doivent être saisies à partir de documents officiels et datés.
- Les ratios dépendent de la période, des normes comptables et des définitions utilisées. Ils ne suffisent pas à prendre une décision.
- Aucun compte de courtage, ordre réel ou paiement n'est connecté.
- Aucun assistant IA distant n'est connecté.
- Les simulations et calculateurs sont pédagogiques, non des prévisions ni des conseils financiers.
- Le portefeuille virtuel et le journal sont stockés dans le navigateur de l'appareil. Ils ne sont pas synchronisés dans le cloud.

## Sécurité et cadre d'usage

Ne jamais saisir de mot de passe bancaire, code PIN, numéro de carte ou clé API dans cette application. Pour toute démarche d'investissement réel, un mineur doit être accompagné de son représentant légal et passer par un intermédiaire agréé.

## Structure

- `index.html` : interface
- `styles.css` : styles adaptatifs
- `app.js` : logique et stockage local
- `manifest.webmanifest` : métadonnées PWA
- `service-worker.js` : cache hors ligne


## Application Android (APK)

Le projet utilise Capacitor 6 pour emballer l'interface web dans une application Android.

### Génération automatique

Le workflow GitHub Actions `.github/workflows/android-apk.yml` construit un APK de débogage à chaque modification des fichiers de l'application sur `main`, ou manuellement depuis l'onglet **Actions**.

1. Ouvrir le dépôt GitHub puis l'onglet **Actions**.
2. Sélectionner **Build Android APK**.
3. Si nécessaire, utiliser **Run workflow** sur la branche `main`.
4. Attendre la fin du travail avec le statut vert.
5. Ouvrir l'exécution terminée et télécharger l'artefact **investor-lab-android-debug**.
6. Extraire l'archive ZIP pour récupérer `app-debug.apk`.

Cet APK est une version de débogage destinée aux essais. Ce n'est pas encore une version signée de publication Play Store. Le projet Android est généré dans l'environnement de compilation ; il n'est pas nécessaire de posséder Android Studio sur le téléphone pour lancer cette compilation distante.

### Génération locale (ordinateur)

Avec Node.js 20, Java 17 et Android SDK installés :

```bash
npm install
npm run build:web
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```

Le fichier APK est produit dans `android/app/build/outputs/apk/debug/app-debug.apk`.


## Laboratoire stratégique (version 0.6)

- Radar du portefeuille virtuel : valeur suivie, coût d'acquisition, gain/perte latent(e) et concentration de la position dominante.
- Simulateur de choc : applique une variation hypothétique uniforme au portefeuille sans modifier les données enregistrées.
- Carnet de thèses : hypothèse centrale, arguments sourcés, risques, horizon et critères d'invalidation.
- Calendrier manuel : résultats, assemblées générales, dividendes, adjudications, échéances et événements réglementaires.

Ces outils sont des supports d'apprentissage. Les simulations ne sont pas des prévisions et les indicateurs reposent sur les valeurs saisies par l'utilisateur.

## Architecture multi-langage et intégration UTP (version 0.8)

- JavaScript : interface web/PWA, portefeuille virtuel et interactions.
- Python : moteur de calcul auditable dans backend/engine.py ; API HTTP facultative dans backend/api.py.
- C : bibliothèque numérique native/finance_core.c, appelée par Python via ctypes lorsqu'elle est compilée. Python reste le repli portable.
- Android/Java : pont Capacitor natif pour diagnostiquer l'appareil et ouvrir la feuille de partage Android pour une sauvegarde.

### Tests du moteur

```bash
gcc -std=c11 -O2 -fPIC -shared native/finance_core.c -o native/libinvestor_finance.so
gcc -std=c11 -Wall -Wextra -Werror -pedantic native/finance_core.c native/test_finance_core.c -lm -o /tmp/investor-lab-c-test
/tmp/investor-lab-c-test
python -m unittest discover -s tests -v
```

### API Python facultative

```bash
pip install -r requirements.txt
uvicorn backend.api:app --host 127.0.0.1 --port 8000
```

Routes : GET /health, GET /v1/utp/health, POST /v1/utp/modules/{module_name}/status, POST /v1/market/data-quality, POST /v1/company/metrics, POST /v1/portfolio/summary, POST /v1/compound et POST /v1/bond/coupon. Le résumé de portefeuille inclut les indicateurs HHI, nombre effectif et poids des trois premières positions. L'API ne récupère aucun cours en direct et n'exécute aucun ordre. Avant tout hébergement public, ajouter authentification, limitation de débit, HTTPS et politique CORS restrictive. Aucun secret ne doit être intégré au JavaScript distribué.

### Android

Le code source natif conservé dans android-native/ est copié dans le projet Capacitor généré par GitHub Actions. Il ajoute un diagnostic non sensible de l'appareil et le partage Android d'une sauvegarde texte. Le workflow compile et teste séparément les couches Python, C, JavaScript et Android.


### UTP — Universal Technology Platform

Le dossier `utp/` fournit une première couche d'orchestration intégrée :
- `utp/runtime.js` : registre des modules côté interface, bus d'événements, état de santé et journal local.
- `utp/runtime.py` : registre Python, statuts de modules, bus d'événements, journal borné et diagnostic de santé.
- `tests/test_utp.py` : tests du registre, des événements et de la gestion d'erreurs.

Cette version constitue un noyau local d'orchestration, pas encore un réseau distribué autonome. Les modules Python/C et Android gardent leurs frontières : Python appelle la bibliothèque C compilée ; Android expose uniquement les fonctions natives explicitement déclarées. Le moteur distant, les agents IA, la synchronisation multi-appareils et les flux de marché restent à connecter et à sécuriser.

La page **UTP Engine** affiche le registre et les événements du noyau JavaScript. Le script de préparation copie aussi le runtime UTP dans le paquet web utilisé par Capacitor.


### Analyse de concentration du portefeuille

Le résumé du portefeuille virtuel calcule la part de la plus grande position, la part cumulée des trois premières, l’indice HHI (0 à 10 000) et le nombre effectif de positions (10 000 / HHI). Ces indicateurs décrivent la concentration, pas le risque complet : ils ignorent notamment la corrélation, la liquidité, les devises et la qualité des données.

### Qualité des données et API UTP

Le moteur `backend/data_quality.py` attribue un score heuristique aux observations saisies selon la récence de la date et la présence d'une référence de source. Un lien HTTPS augmente le niveau de référence, mais le score ne certifie jamais l'authenticité du site ni l'exactitude du cours. Les observations futures sont signalées. Route : `POST /v1/market/data-quality`.

### API UTP et moteur financier Python

Le service FastAPI expose maintenant :
- `GET /health` : état du service de calcul.
- `GET /v1/utp/health` : diagnostic des modules UTP du processus Python.
- `POST /v1/utp/modules/{module_name}/status?status=busy` : mise à jour d'un statut de diagnostic.
- `POST /v1/company/metrics`, `/v1/portfolio/summary`, `/v1/compound` et `/v1/bond/coupon` : calculs pédagogiques.

Démarrage local : `pip install -r requirements.txt`, puis `uvicorn backend.api:app --host 127.0.0.1 --port 8000`. Pour un accès depuis Internet, il faudra déployer le service derrière HTTPS, ajouter authentification, limites de requêtes et journalisation adaptée. Ne pas exposer directement un serveur de développement ni y envoyer de données sensibles.


## Version 1.0 — moteur de règles et veille juridique documentaire

La page **Règles & droit** ajoute un premier référentiel de contrôle inspiré des structures réglementaires : autorité émettrice, juridiction, publication, entrée en vigueur, version, modifications et champ d'application.

### Sources institutionnelles de départ
- OHADA : catalogue des Actes uniformes et Traité relatif à l'harmonisation du droit des affaires.
- AMF-UMOA : portail réglementaire du marché financier régional, Convention, annexe et textes complémentaires.
- BCEAO : cadre institutionnel de l'UMOA.

Ces liens sont des points d'entrée institutionnels, pas une bibliothèque juridique exhaustive ni une garantie que chaque texte est consolidé. Il faut consulter le document officiel précis, ses modifications et sa date d'effet. Le contrôle automatique ne rend aucun avis juridique et n'établit pas qu'une opération est conforme.

### Moteur de règles
- `backend/rules_engine.py` : catalogue de sources, règles de traçabilité, contrôle de date, revue de juridiction, version et champ d'application.
- `POST /v1/rules/evaluate-observation` : contrôle documentaire d'une observation.
- `GET /v1/rules/catalog` et `GET /v1/rules/sources` : consultation du référentiel.
- `POST /v1/rules/review-legal-text` : grille de complétude d'une revue de texte.
- `tests/test_rules_engine.py` : tests de dates, sources et limites d'interprétation.

Les contrôles de l'interface fonctionnent localement dans le navigateur. Les routes Python sont disponibles uniquement lorsque l'API FastAPI est lancée et hébergée correctement. Aucune donnée de marché ou base de textes n'est synchronisée automatiquement dans cette version.


## Version 1.1 — Intelligence multidomaine

Investor Lab ajoute un espace **Intelligence multidomaine** qui permet d'étudier un même sujet sous plusieurs angles :
- Finance ;
- Psychologie et comportement humain ;
- Commerce et stratégie ;
- Technologie et ingénierie ;
- Économie et politiques publiques ;
- Droit et conformité ;
- Géopolitique ;
- Environnement et durabilité ;
- Sciences et recherche ;
- Cybersécurité et gouvernance des données ;
- Opérations et organisation.

Le moteur local produit, pour les domaines sélectionnés, des questions de vérification, des indicateurs à rechercher et des risques à surveiller. Il conserve jusqu'à 20 analyses dans le stockage local de l'appareil et fonctionne sans connexion. Il ne prétend pas fournir une analyse générative, des données en direct ou des conclusions expertes.

### Moteur Python multidisciplinaire
- `backend/intelligence_engine.py` : référentiel de domaines et fonction `analyze_decision`.
- `GET /v1/intelligence/domains` : domaines et périmètres.
- `POST /v1/intelligence/analyze` : génération d'une grille d'analyse croisée.
- `tests/test_intelligence_engine.py` : tests de couverture des domaines, de génération et de validation.

Le formulaire web fonctionne localement. Les routes API Python nécessitent le démarrage et l'hébergement sécurisé de FastAPI. Les thèmes de psychologie sont conçus pour comprendre les besoins et protéger l'autonomie des personnes, pas pour manipuler leurs comportements.


## Version 1.2 — Knowledge Core

Le Knowledge Core est une base de connaissances locale et traçable, utilisable hors ligne dans l'interface web/PWA. Chaque entrée possède :
- un type distinct : fait sourcé, hypothèse, question, règle à vérifier, définition ou observation ;
- un domaine parmi les 15 disciplines ;
- un titre et un contenu ;
- des métadonnées de provenance : nom de source, URL HTTPS et date ;
- une juridiction facultative, obligatoire pour une entrée de type règle ;
- des étiquettes permettant des rapprochements thématiques.

Les faits exigent une source nommée, une URL HTTPS et une date. Les dates futures et URL non HTTPS sont refusées. Les relations sont calculées à partir des étiquettes et du domaine partagé ; elles ne prouvent ni causalité ni exactitude. L'indice de complétude mesure uniquement la présence de métadonnées et ne valide pas l'éditeur, le contenu ou l'applicabilité d'une loi.

### Moteur et API
- `backend/knowledge_core.py` : validation, recherche et relations thématiques.
- `GET /v1/knowledge/catalog` : types, domaines et principes de provenance.
- `POST /v1/knowledge/validate` : validation des métadonnées d'une entrée.
- `POST /v1/knowledge/search` : recherche sur un ensemble d'entrées fourni par le client.
- `POST /v1/knowledge/relations` : rapprochements par domaine et étiquettes.
- `tests/test_knowledge_core.py` : tests de validation, provenance, recherche et relations.

Les routes FastAPI ne sont pas hébergées automatiquement. L'interface de l'application fonctionne localement et conserve les entrées dans le stockage du navigateur ; les sauvegardes JSON existantes incluent les nouvelles données locales.


## Version 1.3 — Knowledge Graph

Le Knowledge Graph représente visuellement les entrées du Knowledge Core et les rapprochements thématiques entre elles.
- L'interface locale affiche jusqu'à 24 entrées récentes dans un graphe SVG responsive et navigable.
- Un lien est proposé lorsqu'au moins une étiquette est commune ou que les deux entrées appartiennent au même domaine.
- La sélection d'un nœud affiche son contenu et permet d'ouvrir ses relations détaillées.
- Le moteur Python `build_knowledge_graph` construit un graphe borné (100 nœuds et 300 liens maximum par appel) et indique les éléments omis.
- `POST /v1/knowledge/graph` expose ce calcul pour les clients qui fournissent leurs entrées.

Les liens sont des associations de classement, pas des preuves de causalité, de dépendance ou de vérité. Le graphe n'effectue aucune recherche web et ne crée pas de connaissances automatiquement. Les données demeurent locales dans l'application ; l'API ne constitue pas une base de données hébergée.


## Version 1.4 — Research Core

Research Core organise le travail de recherche en dossiers locaux :
- question précise, domaine et hypothèse initiale facultative ;
- sources documentaires ajoutées manuellement avec titre, type, date, URL HTTPS et extrait facultatif ;
- attribution explicite d'un rôle à chaque source : favorable, contradictoire ou contexte ;
- synthèse des positions déclarées, nombre d'hôtes distincts et métadonnées incomplètes ;
- suppression d'une source ou d'un dossier ; sauvegarde incluse dans l'export JSON général.

Le moteur `backend/research_core.py` expose `analyze_dossier` et la route `POST /v1/research/analyze`. Les résultats ne sont pas un score de vérité : les positions sont déclarées par l'utilisateur, les éditeurs ne sont pas authentifiés et aucune recherche web automatique n'est réalisée. Une URL HTTPS ne certifie pas une source.


## Version 1.5 — Decision Core

Decision Core compare de 2 à 10 scénarios sur 1 à 12 critères pondérés. Chaque critère précise son poids et son sens (`higher` ou `lower`). Les valeurs sont normalisées entre 0 et 100 par min-max au sein des scénarios fournis ; le score agrégé est calculé sur les critères renseignés. Un seuil de couverture minimal empêche de classer un scénario trop incomplet. La réponse expose les contributions par critère, les valeurs min/max, les données manquantes, les rangs admissibles et les limites de méthode.

- `backend/decision_core.py` : validation, normalisation, pondération et comparaison.
- `POST /v1/decision/evaluate` : évaluation de scénarios fournis par le client.
- `tests/test_decision_core.py` : tests de classement, couverture, valeurs manquantes et validation.
- Module UTP `decision-core` enregistré dans les runtimes Python et JavaScript.

Les scores dépendent entièrement des critères, poids et valeurs saisis. La normalisation est relative à l'ensemble des options comparées ; l'ajout ou le retrait d'une option peut changer les scores. Un score n'est ni une probabilité, ni une prévision, ni une recommandation. Ce moteur ne collecte aucune donnée externe et ne prend aucune décision à la place de l'utilisateur.


## Version 1.6 — Simulation Core

Simulation Core propose une projection pédagogique déterministe d'une activité sur 1 à 10 ans. Paramètres : chiffre d'affaires initial, marge opérationnelle, croissance annuelle, taux d'imposition, investissement en pourcentage du chiffre d'affaires, dette initiale et taux d'intérêt. Chaque année expose chiffre d'affaires, résultat opérationnel, intérêts, impôt, résultat net, investissement et un indicateur simplifié après investissement.

- `backend/simulation_core.py` : calcul déterministe et validation des hypothèses.
- `POST /v1/simulation/business` : API de simulation.
- `tests/test_simulation_core.py` : tests de projection, pertes et paramètres invalides.
- Module UTP `simulation-core` ajouté aux runtimes Python et JavaScript.

Limites : croissance, marge, fiscalité et investissements sont supposés constants ; dette supposée constante ; pas de BFR, remboursement, inflation, amortissement, change, saisonnalité ni concurrence. L'indicateur après investissement n'est pas un flux de trésorerie normalisé. Aucune donnée externe n'est récupérée et aucun résultat ne constitue une prévision ou un conseil financier.


## Version 1.7 — Market Simulation

Market Simulation modélise un marché fictif à partir de courbes stylisées d'offre et de demande à élasticité constante. L'utilisateur définit le prix initial, les quantités de base, les élasticités, les chocs de demande et d'offre, la vitesse d'ajustement et l'horizon (1 à 24 périodes).

- `backend/market_simulation.py` : calcul déterministe avec validation des paramètres.
- `POST /v1/market/simulate` : endpoint de simulation.
- `tests/test_market_simulation.py` : tests de chocs, de pression sur les prix et de validation.
- Interface mobile « Marché simulé » et module UTP enregistré dans les runtimes Python et JavaScript.

Le modèle suppose des chocs et élasticités constants et un ajustement partiel du prix. Il ignore les stocks, délais de production, coûts, concurrence stratégique, anticipations et interventions publiques. Les quantités sont abstraites : il ne représente ni la BRVM ni un carnet d'ordres. Aucun flux réel n'est connecté ; les résultats ne sont ni des prévisions, ni des prix cibles, ni des conseils financiers.


## Version 1.8 — Advanced Engines et UTP Supervisor

Le centre « Engines avancés » regroupe cinq moteurs :
- **Company Intelligence** : ratios depuis les états financiers saisis (marge, ROE, dette/capitaux propres, dette/trésorerie), alertes de revue et provenance. Un lien HTTPS n'authentifie pas le document.
- **Economic Engine** : indice de stress conventionnel à partir de la croissance, inflation, taux, chocs de change et d'énergie et expositions déclarées. Les poids ne sont pas calibrés statistiquement.
- **Psychology Engine** : grille non clinique de réflexion sur sept biais cognitifs, confiance et nombre de preuves.
- **Strategy Engine** : analyse SWOT qualitative, pistes de revue et étapes de suivi.
- **UTP Supervisor** : diagnostic du runtime navigateur (modules, événements, journaux) et route API Python du processus.

Routes : `POST /v1/company/intelligence`, `POST /v1/economics/scenario`, `POST /v1/psychology/review`, `POST /v1/strategy/review`, `GET /v1/utp/supervisor`.

Tous les moteurs sont déterministes et fondés sur les entrées fournies. Aucun flux réel, service IA distant, diagnostic clinique, avis juridique ou conseil financier n'est ajouté. Le superviseur ne surveille que le processus local concerné.
