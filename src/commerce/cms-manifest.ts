import type { StoreConfig } from './config';
import { featureLabels, siteThemes, sitePlans } from './config';

/**
 * Manifeste de génération du CMS d'un client. Le dépôt `commerce-starter` le
 * lira pour créer uniquement les pages d'administration choisies ici.
 */

export const MANIFEST_VERSION = 1;

type Plan = (typeof sitePlans)[number];

/** Contenu de chaque formule : la maquette est toujours livrée. */
export const planDetails: Record<
  Plan,
  { label: string; summary: string; cms: boolean; excluded: string[] }
> = {
  standard: {
    label: 'Standard',
    summary: 'Maquette seule, sans CMS.',
    cms: false,
    excluded: [],
  },
  'standard-plus': {
    label: 'Standard +',
    summary: 'Maquette et CMS, sans la configuration boutique.',
    cms: true,
    excluded: ['admin/settings/storefront'],
  },
  premium: {
    label: 'Premium',
    summary: 'Maquette, CMS et configuration boutique : tout est inclus.',
    cms: true,
    excluded: [],
  },
};

export const adminPaths = [
  'admin',
  'admin/commandes',
  'admin/produits',
  'admin/fournisseurs',
  'admin/expeditions',
  'admin/stats',
  'admin/messages',
  'admin/catalog-assistant',
  'admin/settings/storefront',
];

/** Réglages CMS qui découlent du choix d'une formule. */
export function applyPlan(plan: Plan) {
  const details = planDetails[plan];
  return {
    plan,
    clientAccess: details.cms,
    pages: Object.fromEntries(
      adminPaths.map((path) => [path, details.cms && !details.excluded.includes(path)]),
    ),
  };
}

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
  ].map((module) => ({
    ...module,
    available: module.enabled,
    enabled: module.enabled && config.cms.pages[module.path] !== false,
  }));
}

export function buildManifest(config: StoreConfig, generatedAt = new Date()) {
  return {
    version: MANIFEST_VERSION,
    generatedAt: generatedAt.toISOString(),
    shop: config.name,
    theme: config.cms.theme,
    themeLabel: siteThemes[config.cms.theme],
    plan: config.cms.plan,
    planLabel: planDetails[config.cms.plan].label,
    includesCms: planDetails[config.cms.plan].cms,
    siteUrl: config.cms.siteUrl || null,
    repository: config.cms.repoUrl || null,
    collaborators: config.cms.collaborators,
    clientCmsEnabled: config.cms.clientAccess,
    adminPages: adminModules(config)
      .filter((module) => planDetails[config.cms.plan].cms && module.enabled)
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
