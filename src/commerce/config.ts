import { z } from 'zod';
import { defaultEditorial, defaultLeagues } from './store-content';

export const featureLabels = {
  reviews: 'Avis clients',
  favorites: 'Favoris',
  newsletter: 'Newsletter',
  promotions: 'Promotions',
  search: 'Recherche avancée',
  leagueNav: 'Accès par championnat',
  personalization: 'Personnalisation',
  sizes: 'Guide des tailles',
  suppliers: 'Gestion des fournisseurs',
  whatsapp: 'Assistant WhatsApp',
  pdf: 'Importation PDF',
  tracking: 'Suivi des expéditions',
  assistant: 'Assistant catalogue',
  batch: 'Traitement des images par lots',
  cookies: 'Bandeau cookies et consentement',
};

const sectionType = z.enum([
  'hero',
  'collections',
  'bestsellers',
  'new',
  'reviews',
  'benefits',
  'faq',
]);
const flags = z
  .object(
    Object.fromEntries(
      Object.keys(featureLabels).map((key) => [key, z.boolean()]),
    ) as Record<keyof typeof featureLabels, z.ZodBoolean>,
  )
  .extend({
    leagueNav: z.boolean().default(true),
    cookies: z.boolean().default(true),
  });

/** Types d'activité proposés pour le modèle de départ du site client. */
export const siteThemes = {
  ecommerce: 'E-commerce',
  restauration: 'Restauration',
  coiffure: 'Coiffure',
  vente: 'Vente',
  services: 'Services',
  autre: 'Autre',
} as const;
/** Formules commerciales : ce qui est livré au client. */
export const sitePlans = ['standard', 'standard-plus', 'premium'] as const;

/** Accès au CMS du client et informations de mise en ligne (espace agence). */
export const cmsSchema = z.object({
  theme: z
    .enum(Object.keys(siteThemes) as [keyof typeof siteThemes, ...Array<keyof typeof siteThemes>])
    .default('ecommerce'),
  /** Premium par défaut : c'est le comportement historique (tout est inclus). */
  plan: z.enum(sitePlans).default('premium'),
  /** Coupé par l'agence : les écrans de gestion du client sont alors verrouillés. */
  clientAccess: z.boolean().default(true),
  /** Pages choisies par l’agence ; une entrée absente conserve le choix par défaut. */
  pages: z.record(z.string(), z.boolean()).default({}),
  /** Adresse publique du site en ligne ; l'administration est à `/admin`. */
  siteUrl: z.union([z.literal(''), z.url({ protocol: /^https?$/ })]).default(''),
  /** Dépôt GitHub du site, au format https://github.com/propriétaire/dépôt. */
  repoUrl: z
    .union([
      z.literal(''),
      z.string().regex(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/i),
    ])
    .default(''),
  /** Comptes GitHub autorisés à modifier le site. */
  collaborators: z.array(z.string().regex(/^[a-z\d](?:[a-z\d-]{0,38})$/i)).default([]),
});
export const defaultCms = cmsSchema.parse({});
/** Polices proposées dans l'administration (toutes chargées localement). */
export const typographies = [
  'Barlow Condensed',
  'Oswald',
  'Bebas Neue',
  'Anton',
  'Montserrat',
  'Poppins',
  'Space Grotesk',
  'Playfair Display',
  'DM Sans Variable',
  'Barlow',
  'Archivo Black',
  'Inter Variable',
] as const;
function emptyDarkPalette() {
  return Object.fromEntries(darkPaletteKeys.map((key) => [key, ''])) as Record<DarkPaletteKey, string>;
}
export const darkModeDefaults = ['system', 'light', 'dark'] as const;
export const darkModeDefaultLabels: Record<(typeof darkModeDefaults)[number], string> = {
  system: 'Suivre l’appareil du visiteur',
  light: 'Clair',
  dark: 'Sombre',
};
export const darkPaletteLabels = {
  background: 'Fond de la page',
  surface: 'Cartes, menus et fenêtres',
  text: 'Texte principal',
  muted: 'Texte secondaire',
  primary: 'Boutons et en-tête',
  accent: 'Couleur d’accent',
} as const;
export type DarkPaletteKey = keyof typeof darkPaletteLabels;
export const darkPaletteKeys = Object.keys(darkPaletteLabels) as DarkPaletteKey[];
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const imageSource = z.string().regex(/^(\/(?!\/)|https?:\/\/|data:image\/).+/i);
const redirectUrl = z.string().regex(/^(?:\/(?!\/)[^\s]*|#[^\s]+|https?:\/\/[^\s]+)$/i);
const navItem = z.object({
  label: z.string().min(1),
  href: z.string().startsWith('/'),
  ariaLabel: z.string().trim().min(1).optional(),
});
export const configSchema = z.object({
  name: z.string().trim().min(1),
  logo: imageSource,
  favicon: imageSource,
  primary: color,
  accent: color,
  text: color.default('#10162b'),
  muted: color.default('#596071'),
  onPrimary: color.default('#ffffff'),
  onAccent: color.default('#ffffff'),
  typography: z.enum(typographies),
  corners: z.number().min(0).max(24),
  promotion: z.string(),
  /** Prénom de l'assistant de la boutique, affiché dans le chat flottant. */
  assistantName: z.string().trim().min(1).max(24).default('Dribble'),
  /** Affiche ou masque l'assistant flottant sur la boutique. */
  assistantEnabled: z.boolean().default(true),
  /** Couleurs de l'assistant ; vide = suit les couleurs du thème. */
  assistantColor: z.union([color, z.literal('')]).default(''),
  assistantBubble: z.union([color, z.literal('')]).default(''),
  assistantBackground: z.union([color, z.literal('')]).default(''),
  /** Affiche le bouton lune/soleil du mode sombre dans l'en-tête. */
  darkModeEnabled: z.boolean().default(true),
  /** Thème de départ avant le choix du visiteur ; « system » suit son appareil. */
  darkModeDefault: z.enum(darkModeDefaults).default('system'),
  /** Couleurs du mode sombre ; vide = calcul automatique à partir du thème clair. */
  darkPalette: z
    .object(
      Object.fromEntries(
        darkPaletteKeys.map((key) => [key, z.union([color, z.literal('')]).default('')]),
      ) as Record<DarkPaletteKey, z.ZodDefault<z.ZodUnion<[z.ZodString, z.ZodLiteral<''>]>>>,
    )
    .default(() => emptyDarkPalette()),
  accessibility: z.record(z.string(), z.string().trim().min(1)).default({}),
  catalogPageSize: z.number().int().min(1).max(100).default(24),
  catalogSelections: z.record(z.string(), z.object({
    productIds: z.array(z.string()).optional(),
    pageSize: z.number().int().min(1).max(100).optional(),
  })).default({}),
  relatedProductCount: z.number().int().min(1).max(100).default(4),
  relatedProductIds: z.array(z.string()).optional(),
  navigation: z.array(navItem),
  pageLinks: z.record(z.string(), z.object({
    label: z.string().trim().min(1),
    href: redirectUrl,
    ariaLabel: z.string().trim().min(1).optional(),
  })).default({}),
  quickNavigation: z.array(navItem).default(defaultLeagues),
  editorial: z
    .object({
      kicker: z.string().max(48),
      backdrop: z.string().max(14),
      mainProduct: z.string(),
      secondProduct: z.string(),
    })
    .default(defaultEditorial),
  features: flags,
  cms: cmsSchema.default(defaultCms),
  sections: z
    .array(
      z.object({
        id: z.string(),
        type: sectionType,
        enabled: z.boolean(),
        position: z.number(),
        title: z.string(),
        subtitle: z.string(),
        variant: z.enum(['standard', 'compact']),
        productIds: z.array(z.string()).optional(),
        href: redirectUrl.optional(),
        ariaLabel: z.string().trim().min(1).optional(),
      }),
    )
    .refine(
      (items) => new Set(items.map((item) => item.id)).size === items.length,
      'Identifiants de section uniques requis.',
    ),
});

export type StoreConfig = z.infer<typeof configSchema>;
export type Section = StoreConfig['sections'][number];

export const defaultConfig: StoreConfig = configSchema.parse({
  name: 'JLSHOP',
  logo: '/images/logo.jpeg',
  favicon: '/images/logo.jpeg',
  primary: '#0a0f1a',
  accent: '#3d7fad',
  text: '#10162b',
  muted: '#596071',
  onPrimary: '#ffffff',
  onAccent: '#ffffff',
  typography: 'Barlow Condensed',
  corners: 10,
  promotion: 'Livraison offerte dès 60 €',
  assistantName: 'Dribble',
  assistantEnabled: true,
  assistantColor: '',
  assistantBubble: '',
  assistantBackground: '',
  darkModeEnabled: true,
  darkModeDefault: 'system',
  darkPalette: emptyDarkPalette(),
  navigation: [
    { label: 'Nouveautés', href: '/catalogue?tri=nouveau' },
    { label: 'Clubs', href: '/catalogue?collection=Clubs' },
    { label: 'Nations', href: '/catalogue?collection=Nations' },
    { label: 'Rétro', href: '/catalogue?collection=Rétro' },
    { label: 'Enfants', href: '/catalogue?collection=Enfants' },
    { label: 'Haïti Collector', href: '/catalogue?collection=Haïti+Collector' },
  ],
  features: Object.fromEntries(
    Object.keys(featureLabels).map((key) => [key, true]),
  ),
  sections: [
    [
      'hero',
      'LE FOOT.\nÀ PORTER.',
      'Des maillots pour le match, les tribunes et tous les jours.',
    ],
    ['bestsellers', 'LES PLUS VENDUS', 'Les favoris des supporters'],
    ['collections', 'TROUVE TON MAILLOT', 'Explore par collection'],
    ['new', 'LES NOUVEAUTÉS', 'Les derniers modèles'],
    ['benefits', 'Pensé pour les supporters', ''],
    [
      'reviews',
      'LA PAROLE AUX SUPPORTERS',
      'Avis fictifs pour la démonstration',
    ],
    ['faq', 'QUESTIONS FRÉQUENTES', ''],
  ].map(([type, title, subtitle], position) => ({
    id: type,
    type,
    title,
    subtitle,
    position,
    enabled: true,
    variant: 'standard',
  })),
});

export interface ConfigurationProvider {
  validate(value: unknown): StoreConfig;
}

export class MockConfigurationProvider implements ConfigurationProvider {
  validate(value: unknown) {
    return configSchema.parse(value);
  }
}
