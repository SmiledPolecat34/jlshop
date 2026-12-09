import { darkPaletteKeys, type DarkPaletteKey, type StoreConfig } from './config';
import {
  accentOnDark,
  contrastRatio,
  luminance,
  fixThemeColors,
  pickThemeColors,
  readableText,
  themeColorKeys,
  type ThemeColors,
} from './contrast';
import { effectiveDark, fixDarkPalette } from './dark-palette';

type Rgb = [number, number, number];

/** Paire texte / fond mesurée dans l'aperçu (couleurs telles qu'affichées). */
export type MeasuredPair = {
  fg: Rgb;
  bg: Rgb;
  min: number;
  zone: 'light' | 'dark';
};

export type AutoFix = {
  /** Couleurs du thème clair après correction. */
  colors: ThemeColors;
  /** Réglages du mode sombre à écrire (seulement ceux qui changent). */
  darkPalette: Partial<Record<DarkPaletteKey, string>>;
  /** Réglages modifiés, par zone. */
  changed: { light: (keyof ThemeColors)[]; dark: DarkPaletteKey[] };
  /** Textes que ces réglages ne suffisent pas à corriger. */
  unresolved: number;
};

/**
 * Éloigne `color` de `other` sans changer de côté : une couleur plus claire
 * s'éclaircit, une plus sombre s'assombrit, jusqu'au ratio demandé. Renvoie
 * null si même le blanc (ou le noir) ne suffit pas.
 */
function pushAway(color: string, other: string, min: number): string | null {
  if (contrastRatio(color, other) + 0.005 >= min) return color;
  const target = luminance(color) >= luminance(other) ? 255 : 0;
  const n = Number.parseInt(color.slice(1), 16);
  const part = (shift: number, amount: number) =>
    Math.round(((n >> shift) & 255) + (target - ((n >> shift) & 255)) * amount)
      .toString(16)
      .padStart(2, '0');
  for (let step = 1; step <= 100; step++) {
    const candidate =
      '#' + part(16, step / 100) + part(8, step / 100) + part(0, step / 100);
    if (contrastRatio(candidate, other) + 0.005 >= min) return candidate;
  }
  return null;
}

const hex = ([r, g, b]: Rgb) =>
  '#' +
  [r, g, b]
    .map((value) =>
      Math.min(255, Math.max(0, Math.round(value))).toString(16).padStart(2, '0'),
    )
    .join('');

function matches(color: Rgb, candidate: string, tolerance = 3) {
  const n = Number.parseInt(candidate.slice(1), 16);
  return (
    Math.abs(color[0] - ((n >> 16) & 255)) <= tolerance &&
    Math.abs(color[1] - ((n >> 8) & 255)) <= tolerance &&
    Math.abs(color[2] - (n & 255)) <= tolerance
  );
}

/** Réglages dont dépend une couleur donnée de la zone (« clair.accent », « sombre.texte »…). */
type Role = string;

// Ordre = priorité : on préfère déplacer un texte avant un fond.
const lightRoles = [
  'text',
  'muted',
  'accent',
  'primary',
  'onPrimary',
  'onAccent',
  'accentOnDark',
].map((key) => 'light.' + key);
const darkRoles = [
  'text',
  'muted',
  'accent',
  'primary',
  'background',
  'surface',
  'onPrimary',
  'onAccent',
].map((key) => 'dark.' + key);
// Couleurs dérivées : calculées à partir d'un autre réglage, jamais modifiées seules.
const derived = new Set([
  'light.accentOnDark',
  'dark.onPrimary',
  'dark.onAccent',
]);

/**
 * Corrige d'un coup tous les contrastes non conformes : les paires de couleurs
 * du thème (clair et sombre) et chaque texte mesuré dans l'aperçu. Pour chaque
 * texte, on repère les réglages qui le colorent, puis on déplace le moins
 * possible le texte — ou, s'il ne peut pas aller plus loin (déjà blanc ou
 * noir), son fond — jusqu'au ratio WCAG AA. Plusieurs passes, car un réglage
 * peut servir à plusieurs endroits.
 */
export function autoFixContrast(
  config: StoreConfig,
  measured: MeasuredPair[],
): AutoFix {
  const light = pickThemeColors(config);
  const dark = effectiveDark(config);
  const originalLight = { ...light };
  const originalDark = { ...dark };

  // Départ : les paires du thème elles-mêmes.
  const lightFixed = fixThemeColors(light).colors;
  const darkFix = fixDarkPalette(config);
  const colors: Record<Role, string> = {};
  for (const key of themeColorKeys) colors['light.' + key] = lightFixed[key];
  for (const key of darkPaletteKeys)
    colors['dark.' + key] = darkFix.palette[key] || dark[key];
  const refreshDerived = () => {
    colors['light.accentOnDark'] = accentOnDark(
      colors['light.accent'],
      colors['light.primary'],
    );
    colors['dark.onPrimary'] = readableText(colors['dark.primary']);
    colors['dark.onAccent'] = readableText(colors['dark.accent']);
  };
  refreshDerived();

  // Couleurs d'origine de chaque réglage, pour reconnaître d'où vient une couleur mesurée.
  const original: Record<Role, string> = {};
  for (const key of themeColorKeys) original['light.' + key] = originalLight[key];
  for (const key of darkPaletteKeys) original['dark.' + key] = originalDark[key];
  original['light.accentOnDark'] = accentOnDark(
    originalLight.accent,
    originalLight.primary,
  );
  original['dark.onPrimary'] = readableText(originalDark.primary);
  original['dark.onAccent'] = readableText(originalDark.accent);

  // Réglages qui colorent une couleur mesurée. Sur un fond sombre, une couleur
  // qui peut venir de l'accent ou de sa variante pour fond sombre vient de la
  // variante, qui se recalcule seule.
  const rolesOf = (color: Rgb, zone: 'light' | 'dark', onDark: boolean) => {
    const found = (zone === 'light' ? lightRoles : darkRoles).filter((role) =>
      matches(color, original[role]),
    );
    const derivedFound = found.filter((role) => derived.has(role));
    if (onDark && derivedFound.length) return derivedFound;
    return found.filter((role) => !derived.has(role) || !onDark);
  };
  type Tracked = {
    pair: MeasuredPair;
    fgRoles: Role[];
    bgRoles: Role[];
  };
  const tracked: Tracked[] = measured.map((pair) => ({
    pair,
    fgRoles: rolesOf(pair.fg, pair.zone, luminance(hex(pair.bg)) < 0.2),
    bgRoles: rolesOf(pair.bg, pair.zone, false).filter(
      (role) => !derived.has(role),
    ),
  }));
  const fgColor = (item: Tracked) =>
    item.fgRoles.length ? colors[item.fgRoles[0]] : hex(item.pair.fg);
  const bgColor = (item: Tracked) =>
    item.bgRoles.length ? colors[item.bgRoles[0]] : hex(item.pair.bg);
  const passes = (item: Tracked) =>
    contrastRatio(fgColor(item), bgColor(item)) + 0.005 >= item.pair.min;

  // Sens dans lequel un réglage a déjà été déplacé : on ne le ramène pas en
  // arrière, sinon deux usages contradictoires se renverraient la balle.
  const direction: Record<Role, 1 | -1> = {};
  const move = (roles: Role[], against: string, min: number) => {
    for (const role of roles) {
      if (derived.has(role)) continue;
      const next = pushAway(colors[role], against, min);
      if (!next || next.toLowerCase() === colors[role].toLowerCase()) continue;
      const way = luminance(next) > luminance(colors[role]) ? 1 : -1;
      if (direction[role] && direction[role] !== way) continue;
      direction[role] = way;
      colors[role] = next;
      return true;
    }
    return false;
  };

  for (let round = 0; round < 12; round++) {
    let changed = false;
    for (const item of tracked) {
      if (passes(item)) continue;
      if (
        move(item.fgRoles, bgColor(item), item.pair.min) ||
        move(item.bgRoles, fgColor(item), item.pair.min)
      ) {
        refreshDerived();
        changed = true;
      }
    }
    if (!changed) break;
  }

  const resultLight = {} as ThemeColors;
  for (const key of themeColorKeys) resultLight[key] = colors['light.' + key];
  const darkPalette: AutoFix['darkPalette'] = {};
  const changedDark: DarkPaletteKey[] = [];
  for (const key of darkPaletteKeys) {
    const next = colors['dark.' + key];
    if (next.toLowerCase() !== originalDark[key].toLowerCase()) {
      darkPalette[key] = next;
      changedDark.push(key);
    }
  }
  const changedLight = themeColorKeys.filter(
    (key) => resultLight[key].toLowerCase() !== originalLight[key].toLowerCase(),
  );
  return {
    colors: resultLight,
    darkPalette,
    changed: { light: changedLight, dark: changedDark },
    unresolved: tracked.filter((item) => !passes(item)).length,
  };
}
