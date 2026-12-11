import { darkPaletteKeys, type DarkPaletteKey, type StoreConfig } from './config';
import {
  accentOnDark,
  contrastRatio,
  fitForeground,
  readableText,
} from './contrast';

/**
 * Le mode sombre inverse la page avec `invert(1) hue-rotate(180deg)`. Ce filtre
 * est son propre inverse : pour obtenir `hex` à l'écran, il faut donc écrire
 * dans la page la couleur que renvoie cette fonction.
 */
export function throughFilter(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = 1 - ((n >> 16) & 255) / 255;
  const g = 1 - ((n >> 8) & 255) / 255;
  const b = 1 - (n & 255) / 255;
  const mixed = [
    -0.574 * r + 1.43 * g + 0.144 * b,
    0.426 * r + 0.43 * g + 0.144 * b,
    0.426 * r + 1.43 * g - 0.856 * b,
  ];
  return (
    '#' +
    mixed
      .map((value) =>
        Math.min(255, Math.max(0, Math.round(value * 255)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

/** Couleurs présentes dans les deux modes, que l'on peut lier. */
export const sharedColorKeys = ['primary', 'accent', 'text', 'muted'] as const;
export type SharedColorKey = (typeof sharedColorKeys)[number];
export const isSharedColor = (key: string): key is SharedColorKey =>
  (sharedColorKeys as readonly string[]).includes(key);

/** Remet les couleurs sombres communes en automatique : elles suivent le clair. */
export const followLight = (
  palette: StoreConfig['darkPalette'],
  keys: readonly SharedColorKey[] = sharedColorKeys,
): StoreConfig['darkPalette'] => ({
  ...palette,
  ...Object.fromEntries(keys.map((key) => [key, ''])),
});

/** Couleur affichée en mode sombre quand le réglage est laissé en automatique. */
export const autoDarkColors = (config: StoreConfig) => ({
  background: throughFilter('#e8eaf0'),
  surface: throughFilter('#ffffff'),
  text: throughFilter(config.text),
  muted: throughFilter(config.muted),
  primary: throughFilter(config.primary),
  accent: throughFilter(config.accent),
});

/**
 * Variables à poser sur la boutique en mode sombre pour les couleurs choisies
 * dans l'administration. Ne renvoie rien si tout est resté en automatique.
 */
export function darkVars(config: StoreConfig): Record<string, string> {
  const palette = config.darkPalette;
  const vars: Record<string, string> = {};
  const ink = palette.primary ? throughFilter(palette.primary) : config.primary;
  const accent = palette.accent ? throughFilter(palette.accent) : config.accent;
  if (palette.background) {
    vars['--dark-page'] = throughFilter(palette.background);
    vars['--paper'] = vars['--dark-page'];
  }
  if (palette.surface) vars['--surface'] = throughFilter(palette.surface);
  if (palette.text) {
    vars['--text'] = throughFilter(palette.text);
    vars['--dark-text'] = vars['--text'];
  }
  if (palette.muted) vars['--muted'] = throughFilter(palette.muted);
  if (palette.primary) {
    vars['--ink'] = ink;
    vars['--on-ink'] = throughFilter(readableText(palette.primary));
  }
  if (palette.accent) {
    vars['--accent'] = accent;
    vars['--on-accent'] = throughFilter(readableText(palette.accent));
    vars['--accent-deep'] = `color-mix(in srgb, ${accent} 77%, black)`;
    vars['--accent-soft'] = `color-mix(in srgb, ${accent} 9%, white)`;
    vars['--accent-line'] = `color-mix(in srgb, ${accent} 28%, white)`;
    vars['--hover'] = `color-mix(in srgb, ${accent} 19%, white)`;
  }
  if (palette.primary || palette.accent)
    vars['--accent-on-dark'] = accentOnDark(accent, ink);
  return vars;
}

/** Couleurs réellement affichées : choix de l'administration, sinon automatique. */
export function effectiveDark(config: StoreConfig) {
  const auto = autoDarkColors(config);
  return Object.fromEntries(
    darkPaletteKeys.map((key) => [key, config.darkPalette[key] || auto[key]]),
  ) as Record<DarkPaletteKey, string>;
}

export type DarkContrastCheck = {
  id: string;
  label: string;
  detail: string;
  foreground: string;
  background: string;
  ratio: number;
  passes: boolean;
};

/**
 * Contrastes du mode sombre au regard du RGAA (critère 3.2, équivalent WCAG
 * 1.4.3) : 4,5:1 minimum pour le texte courant.
 */
export function darkContrastChecks(config: StoreConfig): DarkContrastCheck[] {
  const c = effectiveDark(config);
  const pair = (
    id: string,
    label: string,
    detail: string,
    foreground: string,
    background: string,
  ): DarkContrastCheck => {
    const ratio = contrastRatio(foreground, background);
    return { id, label, detail, foreground, background, ratio, passes: ratio >= 4.5 };
  };
  return [
    pair('text-page', 'Texte principal', 'Sur le fond de la page', c.text, c.background),
    pair('text-surface', 'Texte principal', 'Sur les cartes et fenêtres', c.text, c.surface),
    pair('muted-page', 'Texte secondaire', 'Sur le fond de la page', c.muted, c.background),
    pair('muted-surface', 'Texte secondaire', 'Sur les cartes et fenêtres', c.muted, c.surface),
    pair('accent-page', 'Accent (liens, repères)', 'Sur le fond de la page', c.accent, c.background),
    pair('accent-surface', 'Accent (liens, repères)', 'Sur les cartes et fenêtres', c.accent, c.surface),
    pair('on-primary', 'Texte des boutons', 'Sur la couleur des boutons', readableText(c.primary), c.primary),
    pair('on-accent', 'Texte sur l’accent', 'Sur la couleur d’accent', readableText(c.accent), c.accent),
  ];
}

/**
 * Proposition de correction : rapproche du blanc (ou du noir) les seules
 * couleurs de texte non conformes, sur le fond de la page comme sur les cartes.
 */
export function fixDarkPalette(config: StoreConfig) {
  const c = effectiveDark(config);
  const fit = (color: string) =>
    fitForeground(fitForeground(color, c.background), c.surface);
  const next = { ...config.darkPalette };
  const changed: DarkPaletteKey[] = [];
  for (const key of ['text', 'muted', 'accent'] as const) {
    const fixed = fit(c[key]);
    if (fixed.toLowerCase() !== c[key].toLowerCase()) {
      next[key] = fixed;
      changed.push(key);
    }
  }
  return { palette: next, changed };
}
