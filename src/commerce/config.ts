import { z } from 'zod';

export const featureLabels = {
  reviews: 'Avis clients',
  favorites: 'Favoris',
  newsletter: 'Newsletter',
  promotions: 'Promotions',
  search: 'Recherche avancée',
  personalization: 'Personnalisation',
  sizes: 'Guide des tailles',
  suppliers: 'Gestion des fournisseurs',
  whatsapp: 'Assistant WhatsApp',
  pdf: 'Importation PDF',
  tracking: 'Suivi des expéditions',
  assistant: 'Assistant catalogue',
  batch: 'Traitement des images par lots',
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
const flags = z.object(
  Object.fromEntries(
    Object.keys(featureLabels).map((key) => [key, z.boolean()]),
  ) as Record<keyof typeof featureLabels, z.ZodBoolean>,
);
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const imageSource = z.string().regex(/^(\/(?!\/)|https?:\/\/|data:image\/).+/i);
export const configSchema = z.object({
  name: z.string().trim().min(1),
  logo: imageSource,
  favicon: imageSource,
  primary: color,
  accent: color,
  typography: z.enum(['Barlow Condensed', 'Inter Variable']),
  corners: z.number().min(0).max(24),
  promotion: z.string(),
  navigation: z.array(
    z.object({ label: z.string().min(1), href: z.string().startsWith('/') }),
  ),
  features: flags,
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
  primary: '#10162b',
  accent: '#e5fa52',
  typography: 'Barlow Condensed',
  corners: 10,
  promotion: 'Livraison offerte dès 60 €',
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
    ['collections', 'TROUVE TON MAILLOT', 'Explore par collection'],
    ['bestsellers', 'LES PLUS VENDUS', 'Les favoris des supporters'],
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
