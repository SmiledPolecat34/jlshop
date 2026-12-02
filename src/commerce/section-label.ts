import type { Section } from './config';

const defaults: Record<Section['type'], string> = {
  hero: 'Bannière principale',
  collections: 'Collections',
  bestsellers: 'Meilleures ventes',
  new: 'Nouveautés',
  reviews: 'Avis clients',
  benefits: 'Avantages de la boutique',
  faq: 'Questions fréquentes',
};

/**
 * Nom accessible d'un bloc de l'accueil, annoncé par les lecteurs d'écran.
 * Il suit le contenu du bloc : libellé saisi dans l'administration s'il existe,
 * sinon le titre affiché (sur une seule ligne), sinon le nom du type de bloc.
 */
export function sectionAriaLabel(section: Section) {
  const custom = section.ariaLabel?.trim();
  if (custom) return custom;
  const title = section.title.replace(/\s+/g, ' ').trim();
  if (!title) return defaults[section.type];
  // Titres saisis en capitales : on les passe en casse normale pour les
  // lecteurs d'écran, qui épellent parfois les mots tout en majuscules.
  if (title === title.toUpperCase() && title !== title.toLowerCase()) {
    const lower = title.toLowerCase();
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }
  return title;
}
