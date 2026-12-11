import { contrastRatio, fitForeground, luminance } from './contrast';

/**
 * Zone autorisée d'une couleur dans la palette : la saisie hors zone est ramenée
 * à la teinte la plus proche qui reste lisible.
 */
export type ColorBound = {
  allows: (hex: string) => boolean;
  fit: (hex: string) => string;
  hint: string;
};

/** Rapproche une couleur du blanc ou du noir jusqu'à entrer dans la zone. */
function toward(hex: string, target: 0 | 255, allows: (hex: string) => boolean) {
  const n = Number.parseInt(hex.slice(1), 16);
  for (let step = 0; step <= 100; step++) {
    const candidate =
      '#' +
      [16, 8, 0]
        .map((shift) => {
          const value = (n >> shift) & 255;
          return Math.round(value + ((target - value) * step) / 100)
            .toString(16)
            .padStart(2, '0');
        })
        .join('');
    if (allows(candidate)) return candidate;
  }
  return target ? '#ffffff' : '#000000';
}

const background = (
  allows: (hex: string) => boolean,
  target: 0 | 255,
  hint: string,
): ColorBound => ({ allows, fit: (hex) => toward(hex, target, allows), hint });

export const lightBackground = background(
  (hex) => luminance(hex) >= 0.7,
  255,
  'Mode clair : seuls les fonds clairs sont proposés.',
);

export const darkBackground = background(
  (hex) => luminance(hex) <= 0.035,
  0,
  'Mode sombre : seuls les fonds foncés sont proposés.',
);

/** Texte lisible (4,5:1) sur tous les fonds donnés. */
export function readableOn(backgrounds: string[]): ColorBound {
  const allows = (hex: string) =>
    backgrounds.every((under) => contrastRatio(hex, under) >= 4.5);
  return {
    allows,
    fit: (hex) => backgrounds.reduce((color, under) => fitForeground(color, under), hex),
    hint: 'Seules les couleurs lisibles sur les fonds sont proposées.',
  };
}
