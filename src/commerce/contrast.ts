/** Contraste WCAG 2.x entre deux couleurs hexadécimales (#rrggbb). */

function channel(value: number) {
  const s = value / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16);
  return (
    0.2126 * channel((n >> 16) & 255) +
    0.7152 * channel((n >> 8) & 255) +
    0.0722 * channel(n & 255)
  );
}

/** Texte noir ou blanc, le plus lisible sur la couleur donnée. */
export function readableText(background: string) {
  return contrastRatio('#ffffff', background) >= contrastRatio('#0a0f1a', background)
    ? '#ffffff'
    : '#0a0f1a';
}

export function contrastRatio(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

export type ContrastLevel = 'AAA' | 'AA' | 'large' | 'fail';

export function contrastLevel(ratio: number): ContrastLevel {
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3) return 'large';
  return 'fail';
}

export type ContrastCheck = {
  id: string;
  label: string;
  detail: string;
  foreground: string;
  background: string;
  ratio: number;
  level: ContrastLevel;
  /** Conforme WCAG AA pour du texte courant (4,5:1). */
  passes: boolean;
  /** Réglage modifiable correspondant au texte / au fond (absent : fixe). */
  foregroundKey?: keyof ThemeColors;
  backgroundKey?: keyof ThemeColors;
};

const WHITE = '#ffffff';

/**
 * Paires de couleurs réellement utilisées par la boutique, calculées à partir
 * de la couleur principale et de l'accent choisis dans l'administration.
 */
export const themeColorKeys = [
  'primary',
  'accent',
  'text',
  'muted',
  'onPrimary',
  'onAccent',
] as const;

export type ThemeColors = {
  primary: string;
  accent: string;
  text: string;
  muted: string;
  onPrimary: string;
  onAccent: string;
};

export function contrastChecks(colors: ThemeColors, surface = WHITE) {
  const { primary, accent, text, muted, onPrimary, onAccent } = colors;
  const pair = (
    id: string,
    label: string,
    detail: string,
    foreground: string,
    background: string,
    foregroundKey?: keyof ThemeColors,
    backgroundKey?: keyof ThemeColors,
  ): ContrastCheck => {
    const ratio = contrastRatio(foreground, background);
    return {
      id,
      label,
      detail,
      foreground,
      background,
      ratio,
      level: contrastLevel(ratio),
      passes: ratio >= 4.5,
      foregroundKey,
      backgroundKey,
    };
  };
  return [
    pair(
      'text',
      'Texte principal',
      'Paragraphes sur le fond des cartes',
      text,
      surface,
      'text',
    ),
    pair(
      'headings',
      'Titres',
      'Couleur principale sur le fond des cartes',
      primary,
      surface,
      'primary',
    ),
    pair(
      'on-primary',
      'Texte sur boutons sombres',
      'Libellés sur la couleur principale',
      onPrimary,
      primary,
      'onPrimary',
      'primary',
    ),
    pair(
      'on-accent',
      'Texte sur boutons d’accent',
      'Libellés sur boutons et pastilles',
      onAccent,
      accent,
      'onAccent',
      'accent',
    ),
    pair(
      'accent-text',
      'Accent sur le fond des cartes',
      'Liens, étoiles et mises en avant',
      accent,
      surface,
      'accent',
    ),
    pair(
      'accent-dark',
      'Accent sur fond sombre',
      'Surtitres de la bannière (éclairci automatiquement)',
      accentOnDark(accent, primary),
      primary,
      undefined,
      'primary',
    ),
    pair(
      'muted',
      'Texte secondaire',
      'Descriptions et légendes',
      muted,
      surface,
      'muted',
    ),
  ];
}

function mix(hex: string, target: number, amount: number) {
  const n = Number.parseInt(hex.slice(1), 16);
  const part = (shift: number) => {
    const value = (n >> shift) & 255;
    return Math.round(value + (target - value) * amount)
      .toString(16)
      .padStart(2, '0');
  };
  return '#' + part(16) + part(8) + part(0);
}

/**
 * Rapproche une couleur de texte de la valeur la plus proche qui atteint le
 * ratio AA sur le fond donné : on la déplace vers le noir ou le blanc (le plus
 * contrasté des deux) tant que nécessaire.
 */
export function fitForeground(foreground: string, background: string, min = 4.5) {
  if (contrastRatio(foreground, background) >= min) return foreground;
  const toBlack = contrastRatio('#000000', background);
  const toWhite = contrastRatio('#ffffff', background);
  const target = toBlack >= toWhite ? 0 : 255;
  for (let step = 1; step <= 100; step++) {
    const candidate = mix(foreground, target, step / 100);
    if (contrastRatio(candidate, background) >= min) return candidate;
  }
  return target === 0 ? '#000000' : '#ffffff';
}

/**
 * Variante de l'accent pour le texte posé sur la couleur principale (fonds
 * sombres) : calculée automatiquement pour rester conforme.
 */
export function accentOnDark(accent: string, primary: string) {
  return fitForeground(accent, primary);
}

/**
 * Corrige d'un coup tous les contrastes non conformes en changeant le moins
 * possible chaque couleur. Renvoie les couleurs corrigées et la liste des
 * réglages modifiés.
 */
/** Ne garde que les six réglages de couleur (l'objet reçu peut être la config entière). */
export function pickThemeColors(source: ThemeColors): ThemeColors {
  return {
    primary: source.primary,
    accent: source.accent,
    text: source.text,
    muted: source.muted,
    onPrimary: source.onPrimary,
    onAccent: source.onAccent,
  };
}

export function fixThemeColors(colors: ThemeColors) {
  const next = pickThemeColors(colors);
  next.text = fitForeground(next.text, WHITE);
  next.muted = fitForeground(next.muted, WHITE);
  next.primary = fitForeground(next.primary, WHITE);
  next.accent = fitForeground(next.accent, WHITE);
  next.onAccent = fitForeground(next.onAccent, next.accent);
  next.onPrimary = fitForeground(next.onPrimary, next.primary);
  const changed = themeColorKeys.filter(
    (key) => next[key].toLowerCase() !== colors[key].toLowerCase(),
  );
  return { colors: next, changed };
}
