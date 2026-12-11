/**
 * Dispositions de l'accueil : ordre et visibilité des sections, format de la
 * bannière. Elles ne touchent jamais aux couleurs (voir les presets).
 */
import type { StoreConfig } from './config';

export type SectionType = StoreConfig['sections'][number]['type'];

export type Layout = {
  id: string;
  label: string;
  description: string;
  hero: 'standard' | 'compact';
  /** Sections affichées, dans l'ordre ; les autres sont masquées. */
  order: SectionType[];
};

export const layouts: Layout[] = [
  {
    id: 'classique',
    label: 'Classique JLSHOP',
    description: 'L’équilibre d’origine',
    hero: 'standard',
    order: ['hero', 'bestsellers', 'collections', 'new', 'benefits', 'reviews', 'faq'],
  },
  {
    id: 'collections',
    label: 'Collections en avant',
    description: 'Explorer par club et nation',
    hero: 'standard',
    order: ['hero', 'collections', 'new', 'bestsellers', 'benefits', 'reviews', 'faq'],
  },
  {
    id: 'nouveautes',
    label: 'Nouveautés en avant',
    description: 'Les derniers modèles d’abord',
    hero: 'standard',
    order: ['hero', 'new', 'bestsellers', 'collections', 'reviews', 'benefits', 'faq'],
  },
  {
    id: 'express',
    label: 'Achat express',
    description: 'Bannière courte, produits tout de suite',
    hero: 'compact',
    order: ['hero', 'bestsellers', 'new', 'collections', 'benefits', 'reviews', 'faq'],
  },
  {
    id: 'confiance',
    label: 'Confiance d’abord',
    description: 'Atouts et avis en tête',
    hero: 'standard',
    order: ['hero', 'benefits', 'reviews', 'bestsellers', 'collections', 'new', 'faq'],
  },
  {
    id: 'epuree',
    label: 'Vitrine épurée',
    description: 'L’essentiel, page courte',
    hero: 'compact',
    order: ['hero', 'collections', 'bestsellers', 'faq'],
  },
];

/** Description d'une disposition créée dans l'administration. */
export const describeLayout = (order: SectionType[], hero: Layout['hero']) =>
  order.length + (order.length > 1 ? ' sections' : ' section') + (hero === 'compact' ? ', bannière courte' : '');

export function layoutChanges(config: StoreConfig, chosen: Layout) {
  const rank = (type: SectionType) => {
    const index = chosen.order.indexOf(type);
    return index < 0 ? chosen.order.length : index;
  };
  return {
    sections: [...config.sections]
      .sort((a, b) => rank(a.type) - rank(b.type))
      .map((section, position) => ({
        ...section,
        position,
        enabled: chosen.order.includes(section.type),
        variant: section.type === 'hero' ? chosen.hero : section.variant,
      })),
  };
}
