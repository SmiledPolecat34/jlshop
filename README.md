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
| `/` et `/catalogue` | Collections, filtres, recherche, favoris et fiches produit |
| `/panier` et `/commande` | Quantités, flocage, totaux et confirmation fictive |
| `/suivi` | Consultation par référence, dont `JL-1001` |
| `/admin/commandes` | Détail, sélections groupées, préparation par fournisseur et confirmation de transmission |
| `/admin/expeditions` | Exemple GOFO, import et lecture locale de PDF, saisie manuelle, suivi et notification simulée |
| `/admin/catalog-assistant` | Recherche locale avec **PSG domicile**, comparaison, format carré WebP et import simulé |
| `/admin/settings/storefront` | Identité, contenu des sections, ordre, aperçu et activation des fonctionnalités |

Le fichier [bordereau d’exemple](public/bordereau-gofo-demo.pdf) contient la référence JL-1001. La lecture PDF examine le texte des cinq premières pages. Les scans nécessitent une saisie manuelle. Toutes les modifications utilisent la clé locale `jlshop-demo-v1`. Une nouvelle fenêtre de navigation privée permet de retrouver les données initiales.

## Organisation

- `src/app` contient les routes Next.js App Router, la métadonnée robots et les styles de la boutique.
- `src/components` contient l’interface et le registre de sections d’accueil. Les composants partagés affichent les produits et les éléments de marque.
- `src/commerce/data.ts` contient les types, données fictives et calculs de prix.
- `src/commerce/store.ts` fournit les opérations de démonstration et la persistance Zustand.
- `src/commerce/config.ts` définit le schéma Zod, les paramètres par défaut et le contrat de configuration.
- `src/commerce/shipping.ts` gère la lecture locale du bordereau et les rapprochements de références.

Le logo et les deux photos PSG proviennent des fichiers fournis. Les autres modèles utilisent des silhouettes temporaires. Les catégories et plusieurs noms de produits viennent du [catalogue Wix de JLSHOP](https://jlsh00p.wixsite.com/jlshop). Les accueils de Wix et de [CentralMaillot](https://centralmaillot.com/) ont été consultés en tailles ordinateur et mobile. La direction graphique est propre à JLSHOP.

## Réutilisation et intégrations futures

Créer ultérieurement un dépôt GitHub Template `commerce-starter` à partir de ce code. Remplacer les images de `public/images`, les données de `src/commerce/data.ts` et `defaultConfig`. Enregistrer les variantes d’interface dans les composants, puis vérifier les sections et fonctionnalités activées. Modifier le nom du paquet et la clé de stockage avant de créer une autre boutique sur la même origine.

Pour une intégration Shopify, connecter la Storefront API au catalogue et aux collections, puis remplacer le panier local par Shopify Cart et sa redirection Checkout. Placer l’Admin GraphQL API et la vérification des signatures des webhooks derrière des routes serveur authentifiées. Utiliser Customer Account API pour les historiques et le suivi. Utiliser les métachamps et métaobjets comme sources de configuration selon les besoins. Une future intégration WhatsApp peut encoder le texte du brouillon dans un lien Click to Chat fourni pour le numéro vérifié du fournisseur. Aucune clé ni endpoint commercial n’est nécessaire à la maquette.

L’administration de démonstration est accessible à tout utilisateur du navigateur. Les données persistées peuvent être modifiées localement. Un environnement commercial devra authentifier les accès, valider les écritures côté serveur et utiliser un stockage partagé.

## Vérification

```bash
pnpm lint
pnpm typecheck
pnpm exec playwright install chromium
pnpm test
pnpm build
```

Les tests Playwright couvrent la commande fictive, la transmission fournisseur, l’import PDF, le suivi, le traitement des images, les réglages persistants et les largeurs de 375, 430, 768, 1440 et 1920 px.

Les captures sont disponibles dans [docs/captures](docs/captures) pour la boutique et l’administration aux formats 375 et 1440 px.
