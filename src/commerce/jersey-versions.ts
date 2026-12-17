/** Échelle de l'effet de coupe, de la plus près du corps à la plus ample. */
export const fitScale = ['Skinny', 'Ajusté', 'Droit', 'Large'] as const;

/** Les deux qualités proposées pour un maillot de la catégorie « Maillots ». */
export const jerseyVersions = [
  {
    id: 'supporter',
    label: 'Supporter',
    summary: 'Coupe plus ample, écussons brodés',
    /** Effet recherché sur l'échelle de coupe. */
    effect: 'Large',
    effectNote:
      'Coupe plus ample et décontractée : de l’aisance aux épaules et au ventre, le maillot tombe droit. Prends ta taille habituelle.',
    /** Rang sur `fitScale`. */
    scale: 3,
    /** Tailles à ajouter au conseil calculé pour la coupe large. */
    sizeShift: 0,
    hint: 'Prends ta taille habituelle.',
  },
  {
    id: 'joueur',
    label: 'Joueur',
    summary: 'Coupe ajustée, tissu léger et respirant, écussons thermocollés',
    effect: 'Ajusté (skinny)',
    effectNote:
      'Coupe près du corps, façon maillot de joueur : épaules et torse marqués, silhouette fuselée. Si tu hésites ou que tu aimes être à l’aise, prends une taille au-dessus.',
    scale: 1,
    sizeShift: 1,
    hint: 'Près du corps : prends une taille au-dessus si tu aimes être à l’aise.',
  },
] as const;

export type JerseyVersion = (typeof jerseyVersions)[number]['id'];
export const defaultJerseyVersion: JerseyVersion = 'supporter';

export const hasJerseyVersions = (category: string) => category === 'Maillots';
