import type { StoreConfig } from '@/commerce/config';
import { theme } from '../shared';

/**
 * Repère, dans l'aperçu de la boutique, les textes dont le contraste réel
 * (couleur calculée du texte contre son fond effectif) est inférieur au seuil
 * WCAG AA : 4,5:1 pour du texte courant, 3:1 pour du grand texte. Les éléments
 * fautifs reçoivent l'attribut `data-a11y-contrast`, que l'aperçu entoure en
 * rouge.
 */

type Rgba = [number, number, number, number];
export type Rgb = [number, number, number];

const ATTRIBUTE = 'data-a11y-contrast';
const skipTags = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'SVG',
  'IMG',
  'CANVAS',
  'VIDEO',
  'IFRAME',
  'OPTION',
]);

function parseColor(value: string): Rgba | null {
  if (!value || value === 'transparent') return null;
  const modern = /^color\(srgb\s+([^)]+)\)$/.exec(value);
  if (modern) {
    const [channels, alpha] = modern[1].split('/');
    const [r, g, b] = channels.trim().split(/\s+/).map(Number);
    return [r * 255, g * 255, b * 255, alpha ? Number(alpha) : 1];
  }
  const legacy = /^rgba?\(([^)]+)\)$/.exec(value);
  if (!legacy) return null;
  const parts = legacy[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  if (parts.length < 3 || parts.some(Number.isNaN)) return null;
  return [parts[0], parts[1], parts[2], parts[3] ?? 1];
}

function over(top: Rgba, below: [number, number, number]): [number, number, number] {
  const a = top[3];
  return [
    top[0] * a + below[0] * (1 - a),
    top[1] * a + below[1] * (1 - a),
    top[2] * a + below[2] * (1 - a),
  ];
}

function luminance([r, g, b]: [number, number, number]) {
  const channel = (value: number) => {
    const s = Math.max(0, Math.min(255, value)) / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** Fond effectif d'un élément ; null si une image ou un dégradé est dessous. */
function effectiveBackground(
  element: Element,
  view: Window,
): [number, number, number] | null {
  const layers: Rgba[] = [];
  for (
    let node: Element | null = element;
    node;
    node = node.parentElement
  ) {
    const style = view.getComputedStyle(node);
    if (style.backgroundImage && style.backgroundImage !== 'none') return null;
    const color = parseColor(style.backgroundColor);
    if (color && color[3] > 0) {
      layers.push(color);
      if (color[3] >= 1) break;
    }
  }
  let base: [number, number, number] = [255, 255, 255];
  for (let index = layers.length - 1; index >= 0; index--)
    base = over(layers[index], base);
  return base;
}

export function clearContrastMarks(doc: Document) {
  doc
    .querySelectorAll('[' + ATTRIBUTE + ']')
    .forEach((element) => element.removeAttribute(ATTRIBUTE));
}

/**
 * Couleur vue à l'écran en mode sombre : la page entière passe par
 * `invert(1) hue-rotate(180deg)` (voir dark-mode.css).
 */
export function throughDarkFilter([r, g, b]: Rgb): Rgb {
  const inverted = [255 - r, 255 - g, 255 - b];
  const [ir, ig, ib] = inverted;
  const clamp = (value: number) => Math.min(255, Math.max(0, value));
  return [
    clamp(-0.574 * ir + 1.43 * ig + 0.144 * ib),
    clamp(0.426 * ir + 0.43 * ig + 0.144 * ib),
    clamp(0.426 * ir + 1.43 * ig - 0.856 * ib),
  ];
}

/** Paire texte / fond réellement vue à l'écran. */
export type ContrastPair = {
  element: Element;
  /** Couleur du texte (mélangée à son fond) et fond effectif, tels qu'affichés. */
  fg: Rgb;
  bg: Rgb;
  ratio: number;
  /** Seuil WCAG AA : 4,5:1, ou 3:1 pour du grand texte. */
  min: number;
  /** Palette concernée : le mode sombre, ou la palette claire (y compris les blocs
   * qui gardent leurs couleurs d'origine en mode sombre). */
  zone: 'light' | 'dark';
};

function ratioOf(a: Rgb, b: Rgb) {
  const high = Math.max(luminance(a), luminance(b));
  const low = Math.min(luminance(a), luminance(b));
  return (high + 0.05) / (low + 0.05);
}

/** Toutes les paires texte / fond du thème actuellement affiché dans l'aperçu. */
export function collectPairs(doc: Document): ContrastPair[] {
  const view = doc.defaultView;
  if (!view || !doc.body) return [];
  const dark = doc.documentElement.getAttribute('data-theme') === 'dark';
  const pairs: ContrastPair[] = [];
  doc.body.querySelectorAll('*').forEach((element) => {
    if (skipTags.has(element.tagName.toUpperCase())) return;
    if (element.closest('svg, [aria-hidden="true"], [inert]')) return;
    const hasText = [...element.childNodes].some(
      (node) => node.nodeType === 3 && (node.textContent ?? '').trim() !== '',
    );
    if (!hasText) return;
    if (element.matches(':disabled')) return;
    const style = view.getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden') return;
    const rect = element.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const foreground = parseColor(style.color);
    const background = effectiveBackground(element, view);
    if (!foreground || !background) return;
    let text = over(foreground, background);
    let behind = background;
    // Les blocs ré-inversés (bannière, cartes de collection) gardent leurs couleurs.
    const mapped = dark && !element.closest('.hero, .collection-card');
    if (mapped) {
      text = throughDarkFilter(text);
      behind = throughDarkFilter(behind);
    }
    const size = Number.parseFloat(style.fontSize);
    const weight = Number.parseInt(style.fontWeight, 10) || 400;
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    pairs.push({
      element,
      fg: text,
      bg: behind,
      ratio: ratioOf(text, behind),
      min: large ? 3 : 4.5,
      zone: mapped ? 'dark' : 'light',
    });
  });
  return pairs;
}

export const failing = (pair: ContrastPair) => pair.ratio + 0.005 < pair.min;

/** Marque les textes non conformes et renvoie leur nombre. */
export function scanContrast(doc: Document): number {
  if (!doc.defaultView || !doc.body) return 0;
  clearContrastMarks(doc);
  let failures = 0;
  for (const pair of collectPairs(doc)) {
    if (!failing(pair)) continue;
    pair.element.setAttribute(ATTRIBUTE, pair.ratio.toFixed(2));
    failures += 1;
  }
  return failures;
}

/**
 * Paires des deux thèmes, quel que soit celui affiché : le thème absent est
 * posé le temps d'une mesure, puis rétabli avant tout affichage.
 */
export function collectBothSchemes(
  doc: Document,
  config: StoreConfig,
  apply: (root: HTMLElement, scheme: 'light' | 'dark') => void,
): { light: ContrastPair[]; dark: ContrastPair[] } {
  const root = doc.documentElement;
  const shown = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  const storefronts = [...doc.querySelectorAll<HTMLElement>('.storefront')];
  // Variables du thème de chaque côté : on pose celles du thème voulu et on
  // retire les autres, comme le fait l'affichage lui-même.
  const themes = {
    light: theme(config, false) as Record<string, string>,
    dark: theme(config, true) as Record<string, string>,
  };
  const names = new Set([...Object.keys(themes.light), ...Object.keys(themes.dark)]);
  // On rétablit le style exact d'avant la mesure : le recalculer depuis une
  // configuration périmée laisserait d'anciennes couleurs dans l'aperçu.
  const kept = [root, ...storefronts].map(
    (element) => [element, element.getAttribute('style')] as const,
  );
  const restore = () => {
    apply(root, shown);
    for (const [element, style] of kept)
      if (style === null) element.removeAttribute('style');
      else element.setAttribute('style', style);
  };
  const swap = (scheme: 'light' | 'dark') => {
    apply(root, scheme);
    for (const element of storefronts)
      for (const name of names) {
        const value = themes[scheme][name];
        if (value === undefined) element.style.removeProperty(name);
        else element.style.setProperty(name, value);
      }
  };
  const result = { light: [] as ContrastPair[], dark: [] as ContrastPair[] };
  root.setAttribute('data-contrast-scan', '');
  try {
    for (const scheme of config.darkModeEnabled
      ? (['light', 'dark'] as const)
      : (['light'] as const)) {
      if (scheme !== shown) swap(scheme);
      result[scheme] = collectPairs(doc);
      if (scheme !== shown) restore();
    }
    // Recalcule le style avec les transitions coupées : le thème rétabli ne
    // doit pas s'animer depuis l'état de mesure.
    void doc.defaultView?.getComputedStyle(doc.body).color;
  } finally {
    root.removeAttribute('data-contrast-scan');
  }
  return result;
}
