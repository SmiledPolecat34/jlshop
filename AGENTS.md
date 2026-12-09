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

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- When graphify-out/graph.json exists, use the graph before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. For a precise structural lookup, run a terse `file:line` command — `graphify def NAME`, `graphify callers NAME` / `graphify callees NAME` (add `--depth 3` for callers of callers), `graphify chain FROM TO`, `graphify importers FILE`, `graphify tests NAME`, or `graphify outline FILE`; `callers` already cross-checks with rg, so do not grep again to confirm. Use `graphify query "<question>"` for a broad question about how a feature spans files. Read raw files only for the lines these commands point to. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
