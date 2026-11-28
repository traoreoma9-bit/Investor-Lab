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
