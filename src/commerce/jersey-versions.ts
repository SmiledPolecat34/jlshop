/** Les deux qualités proposées pour un maillot de la catégorie « Maillots ». */
export const jerseyVersions = [
  {
    id: 'supporter',
    label: 'Supporter',
    summary: 'Coupe plus ample, écussons brodés',
  },
  {
    id: 'joueur',
    label: 'Joueur',
    summary: 'Coupe ajustée, tissu léger et respirant, écussons thermocollés',
  },
] as const;

export type JerseyVersion = (typeof jerseyVersions)[number]['id'];
export const defaultJerseyVersion: JerseyVersion = 'supporter';

export const hasJerseyVersions = (category: string) => category === 'Maillots';
