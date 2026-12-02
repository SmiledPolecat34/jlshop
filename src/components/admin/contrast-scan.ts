/**
 * Repère, dans l'aperçu de la boutique, les textes dont le contraste réel
 * (couleur calculée du texte contre son fond effectif) est inférieur au seuil
 * WCAG AA : 4,5:1 pour du texte courant, 3:1 pour du grand texte. Les éléments
 * fautifs reçoivent l'attribut `data-a11y-contrast`, que l'aperçu entoure en
 * rouge.
 */

type Rgba = [number, number, number, number];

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

/** Marque les textes non conformes et renvoie leur nombre. */
export function scanContrast(doc: Document): number {
  const view = doc.defaultView;
  if (!view || !doc.body) return 0;
  clearContrastMarks(doc);
  let failures = 0;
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
    const text = over(foreground, background);
    const high = Math.max(luminance(text), luminance(background));
    const low = Math.min(luminance(text), luminance(background));
    const ratio = (high + 0.05) / (low + 0.05);
    const size = Number.parseFloat(style.fontSize);
    const weight = Number.parseInt(style.fontWeight, 10) || 400;
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    if (ratio + 0.005 < (large ? 3 : 4.5)) {
      element.setAttribute(ATTRIBUTE, ratio.toFixed(2));
      failures += 1;
    }
  });
  return failures;
}
