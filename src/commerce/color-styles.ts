/**
 * Palettes de couleurs (presets) : quatre palettes JL prêtes à l’emploi, adaptées des palettes du dépôt
 * UI UX Pro Max (data/colors.csv) et ajustés pour rester lisibles en clair
 * comme en sombre.
 */
import { emptyDarkPalette, type StoreConfig } from './config';

type StyleColors = Pick<
  StoreConfig,
  | 'primary'
  | 'accent'
  | 'text'
  | 'muted'
  | 'onPrimary'
  | 'onAccent'
  | 'pageColor'
  | 'surfaceColor'
>;

export type ColorStyle = {
  id: string;
  name: string;
  mood: string;
  colors: StyleColors;
  dark: { background: string; surface: string };
};

const white = '#ffffff';

export const colorStyles: ColorStyle[] = [
  {
    id: 'rouge-stade',
    name: 'JL Toretto',
    mood: 'Rouge sportif',
    colors: {
      primary: '#450a0a',
      accent: '#b91c1c',
      text: '#1f1213',
      muted: '#66494b',
      onPrimary: white,
      onAccent: white,
      pageColor: '#fef7f7',
      surfaceColor: white,
    },
    dark: { background: '#160b0c', surface: '#221315' },
  },
  {
    id: 'noir-or',
    name: 'JL Goldo',
    mood: 'Noir et or',
    colors: {
      primary: '#1c1917',
      accent: '#855309',
      text: '#0c0a09',
      muted: '#57534e',
      onPrimary: white,
      onAccent: white,
      pageColor: '#fafaf9',
      surfaceColor: white,
    },
    dark: { background: '#12100e', surface: '#1c1917' },
  },
  {
    id: 'bleu-club',
    name: 'JL Blouno',
    mood: 'Bleu club',
    colors: {
      primary: '#172554',
      accent: '#1d4ed8',
      text: '#0f172a',
      muted: '#475569',
      onPrimary: white,
      onAccent: white,
      pageColor: '#f8fafc',
      surfaceColor: white,
    },
    dark: { background: '#0a0f1e', surface: '#121a30' },
  },
  {
    id: 'vert-terrain',
    name: 'JL Verdo',
    mood: 'Vert terrain',
    colors: {
      primary: '#064e3b',
      accent: '#047857',
      text: '#06251c',
      muted: '#45605a',
      onPrimary: white,
      onAccent: white,
      pageColor: '#f3faf7',
      surfaceColor: white,
    },
    dark: { background: '#08130f', surface: '#0f1f19' },
  },
];

/** Tout ce qu'une palette règle ; le reste de la boutique n'est pas touché. */
export const paletteKeys = [
  'primary',
  'accent',
  'text',
  'muted',
  'onPrimary',
  'onAccent',
  'pageColor',
  'surfaceColor',
  'darkPalette',
  'linkColors',
  'assistantColor',
  'assistantBubble',
  'assistantBackground',
  'darkModeEnabled',
  'darkModeDefault',
] as const satisfies readonly (keyof StoreConfig)[];

export type Palette = Pick<StoreConfig, (typeof paletteKeys)[number]>;

export const paletteOf = (config: StoreConfig) =>
  Object.fromEntries(paletteKeys.map((key) => [key, config[key]])) as Palette;

export const samePalette = (a: Palette, b: Palette) =>
  paletteKeys.every((key) =>
    key === 'darkPalette'
      ? Object.entries(a.darkPalette).every(
          ([name, value]) =>
            value.toLowerCase() ===
            b.darkPalette[name as keyof Palette['darkPalette']].toLowerCase(),
        )
      : String(a[key]).toLowerCase() === String(b[key]).toLowerCase(),
  );

/** Palette d'origine d'un style JL : les couleurs sombres communes suivent le clair. */
export const stylePalette = (style: ColorStyle): Palette => ({
  ...style.colors,
  linkColors: true,
  darkPalette: { ...emptyDarkPalette(), ...style.dark },
  assistantColor: '',
  assistantBubble: '',
  assistantBackground: '',
  darkModeEnabled: true,
  darkModeDefault: 'system',
});

export type Preset = { id: string; name: string; config: StoreConfig };

/**
 * Enregistrement automatique : le preset actif reprend les couleurs de la
 * boutique. Une palette JL n'est conservée que si elle diffère de l'origine.
 */
export function syncActivePreset(
  presets: Preset[],
  activeId: string,
  config: StoreConfig,
): Preset[] {
  if (!activeId) return presets;
  const style = colorStyles.find((entry) => entry.id === activeId);
  const palette = paletteOf(config);
  if (style && samePalette(palette, stylePalette(style)))
    return presets.filter((preset) => preset.id !== activeId);
  const known = presets.find((preset) => preset.id === activeId);
  if (known)
    return presets.map((preset) =>
      preset === known ? { ...preset, config: { ...preset.config, ...palette } } : preset,
    );
  return style ? [...presets, { id: style.id, name: style.name, config }] : presets;
}
