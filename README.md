# JLSHOP

Maquette locale d’une boutique de football et de son espace de gestion. L’état de démonstration est propre au navigateur. Les prix, stocks, délais, avis et commandes sont fictifs.

## Lancement

Node.js 24 et pnpm 10.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Sans installation globale de pnpm, préfixer les commandes par `npx --yes`. Ouvrir `http://localhost:3000/demo` pour accéder aux parcours. Le site indique aux moteurs de recherche de ne pas l’indexer.

## Parcours

| Route | Démonstration |
| --- | --- |
| `/` et `/catalogue` | Sélection de maillots, navigation persistante, filtres latéraux sur ordinateur, recherche avec aperçus, favoris et fiches avec zoom |
| `/catalogue?collection=Nations` | Sélection par pays et filtre de navigation par région |
| `/panier` et `/commande` | Aperçu du panier depuis la navigation, quantités, flocage, totaux et confirmation fictive |
| `/suivi` | Consultation par référence, dont `JL-1001`, copie du numéro et lien vers le transporteur |
| `/admin/commandes` | Détail, sélections groupées, préparation par fournisseur et confirmation de transmission |
| `/admin/fournisseurs` | Ajout, édition, suppression, numéro WhatsApp fictif et attribution de produits |
| `/admin/expeditions` | Exemple GOFO, extraction PDF locale, rapprochement par référence, nom et code postal, puis validation et notification simulées |
| `/admin/catalog-assistant` | Bibliothèque multiclub, filtre par équipe, traitement par lot, comparaison côte à côte ou au curseur et import WebP simulé |
| `/admin/settings/storefront` | Identité, sections, liens, sélections de produits et aperçu responsive |

Le CMS propose un aperçu ordinateur, tablette et mobile, avec orientation portrait ou paysage pour les appareils tactiles. Les liens de navigation existants sont modifiables. Un bouton de redirection peut être ajouté aux pages proposées et les liens des sections d’accueil peuvent être personnalisés. Les produits des sections, du catalogue par collection et des suggestions des fiches sont configurables. Les dispositions proposées réorganisent les sections et changent la palette. Les presets personnalisés sauvegardent la configuration en cours et se réappliquent dans l’aperçu avant enregistrement. Les réglages et presets sont enregistrés localement dans le navigateur.

Les libellés d’accessibilité des principaux contrôles sont configurables dans la section correspondante du CMS. Les liens du menu, les boutons ajoutés aux pages et les sections peuvent aussi recevoir un libellé spécifique. Les valeurs proposées restent utilisées lorsque les champs sont vides.

Les typographies proposées par le CMS sont installées localement avec Fontsource. Elles s’appliquent aux titres et sont visibles dans l’aperçu avant l’enregistrement.
| `/credits-photos` | Provenance, auteur et licence des photos de démonstration |

Le [bordereau d’exemple](public/bordereau-gofo-demo.pdf) contient JL-1001, Camille Martin et 75011. Une référence exacte sans indice contradictoire ou un couple nom–code postal unique produit une suggestion. La validation reste manuelle. En cas d’homonymie, de données contradictoires ou d’indice insuffisant, le gestionnaire choisit lui-même la commande. La lecture PDF examine les cinq premières pages de texte. Les scans nécessitent une saisie manuelle. Les liens de suivi ouvrent les portails des transporteurs, où le numéro peut être collé.

Les nouveaux paniers et commandes utilisent l’association fournisseur en vigueur à la validation. La suppression désassocie les produits pour les futurs achats et préserve l’historique des commandes. Le numéro WhatsApp est stocké au format international et sert à la simulation locale.

Toutes les modifications utilisent la clé locale `jlshop-demo-v1`. Les données existantes sont conservées lors du chargement. Une nouvelle fenêtre de navigation privée permet de retrouver les données initiales.

## Organisation

### Catalogue Wix

La maquette charge localement les 394 fiches publiques du catalogue JLSHOP et leurs galeries. Les 803 photos récupérées sont dans `public/images/wix-catalog`. Les fiches qui n’ont pas de photo accessible affichent « Photo indisponible ». Au moment de l’import, le CDN Wix a refusé 31 photos, laissant 18 fiches source sans visuel importable.

Pour actualiser les données de démonstration depuis les pages publiques autorisées, lancer `node scripts/import-wix-catalog.mjs`, puis vérifier `src/commerce/wix-catalog.json` et les galeries avant livraison. L’import ne contacte Wix qu’à l’exécution du script.

Les drapeaux d’« Explorer par pays » sont fournis par [flag-icons](https://github.com/lipis/flag-icons) et servis localement depuis `public/images/flags` avec leur licence MIT.

- `src/app` contient les routes Next.js App Router, la métadonnée robots et les styles de la boutique.
- `src/components/storefront/` regroupe navigation, accueil, catalogue, fiches, panier et suivi. `src/components/admin/` contient les écrans de gestion spécialisés. Les points d’entrée de l’interface restent `storefront.tsx` et `admin.tsx`.
- `src/commerce/data.ts` contient les types, données fictives et calculs de prix.
- `src/commerce/services.ts` définit les contrats TypeScript et les services Mock du catalogue, des commandes et des fournisseurs. `src/commerce/store.ts` reste propriétaire de l’état et de la persistance Zustand.
- `src/commerce/config.ts` définit le schéma Zod et la configuration active. `src/commerce/store-content.ts` centralise les mises en avant, collections, liens de championnat et textes d’accueil.
- `src/commerce/shipping.ts` gère la lecture PDF locale, le rapprochement et les liens transporteurs. `catalog-query.ts`, `photos.ts` et `image-processing.ts` gèrent la recherche, la provenance et le format des photos.

Le logo, les deux photos PSG et les douze visuels de la planche proviennent des fichiers fournis. Les visuels découpés sur fond blanc restent dans `public/images/collection-fournie`. Les photos d’archive restent disponibles dans l’assistant avec leurs licences. [Crédits et licences des photos](docs/photo-sources.md)

L’accueil, le catalogue et une fiche de CentralMaillot ont été comparés sur ordinateur et mobile. La direction graphique de la maquette reste propre à JLSHOP. [CentralMaillot](https://centralmaillot.com/)

## Réutilisation et intégrations futures

Créer ultérieurement un dépôt GitHub Template `commerce-starter` à partir de ce code. Remplacer les images de `public/images`, les données de `src/commerce/data.ts` et `defaultConfig`. Enregistrer les variantes d’interface dans les composants, puis vérifier les sections et fonctionnalités activées. Modifier le nom du paquet et la clé de stockage avant de créer une autre boutique sur la même origine.

Pour une intégration Shopify, implémenter `StorefrontCatalogGateway` côté serveur et transformer les résultats Storefront API en objets `Product`. Conserver l’identifiant Shopify de la variante jusqu’au panier, puis remplacer la création locale par Shopify Cart et la redirection Checkout. Placer l’Admin GraphQL API, les mutations de catalogue et la vérification des webhooks derrière des routes serveur authentifiées. Utiliser Customer Account API pour les historiques et le suivi, et les métachamps ou métaobjets pour la configuration. Les fournisseurs et le rapprochement restent des services métiers distincts. Aucune clé ni API commerciale n’est nécessaire à la maquette.

L’administration de démonstration est accessible à tout utilisateur du navigateur. Les données persistées peuvent être modifiées localement. Un environnement commercial devra authentifier les accès, valider les écritures côté serveur et utiliser un stockage partagé.

## Accès CMS, mise en ligne et cookies

La page `/admin/acces-cms` (espace agence) active ou coupe le CMS du client : coupé, toutes les autres pages de gestion affichent un écran verrouillé où le client peut demander la réactivation. Les demandes et les changements apparaissent dans « Retours ». La page enregistre aussi l’adresse du site en ligne, le dépôt GitHub et les comptes autorisés, affiche le lien d’accès `/admin` et exporte `cms-manifest.json`, qui liste les pages d’administration à générer selon les fonctionnalités cochées. Tout reste simulé : aucun dépôt, droit GitHub ou déploiement n’est créé. Le verrou est local et n’authentifie personne : en production, il faut une vraie authentification (GitHub OAuth ou équivalent) et un stockage côté serveur.

Le bandeau de cookies (fonctionnalité « Bandeau cookies et consentement ») propose Tout refuser, Tout accepter ou Personnaliser. Sans choix, seuls les traceurs nécessaires sont actifs. Le choix est gardé 6 mois dans le stockage local et le cookie `jl_consent`, modifiable depuis `/cookies#gerer`. Les données marketing (`trackMarketing` dans `src/commerce/consent.ts`) restent locales et ne sont enregistrées qu’avec consentement.

## Vérification

```bash
pnpm lint
pnpm typecheck
pnpm exec playwright install chromium
pnpm test
pnpm build
```

Les tests Playwright couvrent aussi la gestion des fournisseurs, leurs associations, les homonymes lors du rapprochement, les liens transporteurs, le filtre multiclub, la comparaison au clavier et les filtres mobiles. Les écrans principaux de la boutique et de l’administration sont vérifiés à 375, 430, 768, 1440 et 1920 px. La suite démarre son propre serveur dans `.next-playwright`, y compris quand une session de développement est déjà ouverte.

Les captures de l’accueil, du catalogue, d’une fiche produit et des commandes sont disponibles dans [docs/captures](docs/captures) aux formats 375 et 1440 px.
