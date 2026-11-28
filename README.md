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
