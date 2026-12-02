import type { StoreConfig } from './config';
import { featureLabels } from './config';

/**
 * Manifeste de génération du CMS d'un client. Le dépôt `commerce-starter` le
 * lira pour créer uniquement les pages d'administration choisies ici.
 */

export const MANIFEST_VERSION = 1;

/** Pages de gestion proposées au client, selon les fonctionnalités activées. */
export function adminModules(config: StoreConfig) {
  const { features } = config;
  return [
    { path: 'admin', label: 'Tableau de bord', enabled: true },
    { path: 'admin/commandes', label: 'Commandes', enabled: true },
    { path: 'admin/produits', label: 'Produits', enabled: true },
    { path: 'admin/fournisseurs', label: 'Fournisseurs', enabled: features.suppliers },
    { path: 'admin/expeditions', label: 'Expéditions', enabled: features.tracking },
    { path: 'admin/stats', label: 'Statistiques', enabled: true },
    { path: 'admin/messages', label: 'Messages', enabled: true },
    {
      path: 'admin/catalog-assistant',
      label: 'Assistant catalogue',
      enabled: features.assistant,
    },
    { path: 'admin/settings/storefront', label: 'Configuration boutique', enabled: true },
  ];
}

export function buildManifest(config: StoreConfig, generatedAt = new Date()) {
  return {
    version: MANIFEST_VERSION,
    generatedAt: generatedAt.toISOString(),
    shop: config.name,
    siteUrl: config.cms.siteUrl || null,
    repository: config.cms.repoUrl || null,
    collaborators: config.cms.collaborators,
    clientCmsEnabled: config.cms.clientAccess,
    adminPages: adminModules(config)
      .filter((module) => module.enabled)
      .map(({ path, label }) => ({ path: '/' + path, label })),
    features: Object.fromEntries(
      (Object.keys(featureLabels) as Array<keyof typeof featureLabels>).map((key) => [
        key,
        config.features[key],
      ]),
    ),
  };
}

/** Retourne le nom `propriétaire/dépôt` d'une adresse GitHub valide. */
export function repoName(url: string) {
  return /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/i.exec(url)?.[1] ?? '';
}
