# JLSHOP

## Développement

- Utiliser Node.js 24 et pnpm. Lancer `pnpm dev`, puis accéder à `/demo`.
- Pour valider une modification, lancer `pnpm lint`, `pnpm typecheck`, `pnpm test` et `pnpm build`. Installer Chromium avec `pnpm exec playwright install chromium` si nécessaire.
- Garder TypeScript strict et les libellés de boutique en français. Préserver la navigation clavier, les libellés accessibles et les préférences de réduction des animations.

## Architecture

- Déclarer les pages dans `src/app`. Réutiliser les composants de `src/components` pour les fonctions boutique et gestion.
- Placer types, calculs et données de démonstration dans `src/commerce`. Garder les mutations dans le store local afin que la boutique et l’administration lisent la même commande.
- Étendre le schéma de `src/commerce/config.ts` en même temps que les valeurs par défaut. Enregistrer toute nouvelle section dans le registre d’accueil et appliquer les interrupteurs aux parcours concernés.
- Les données de démonstration restent locales. Les commandes, transmissions WhatsApp, notifications et imports Shopify sont simulés. Le bordereau GOFO est fictif et sert à tester la lecture PDF.

Les futures intégrations et la préparation du dépôt `commerce-starter` sont décrites dans le README.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
