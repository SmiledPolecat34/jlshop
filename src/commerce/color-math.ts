/** Conversions de couleurs de la palette de l'administration (hex ↔ RVB, TSL, TSV). */
export type Triple = [number, number, number];

/** « #abc », « abc » ou « #aabbcc » → « #aabbcc » ; `null` si la saisie est invalide. */
export function parseHex(input: string): string | null {
  const raw = input.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(raw))
    return '#' + [...raw].map((c) => c + c).join('').toLowerCase();
  return /^[0-9a-f]{6}$/i.test(raw) ? '#' + raw.toLowerCase() : null;
}

export function hexToRgb(hex: string): Triple {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]: Triple) {
  return (
    '#' +
    [r, g, b]
      .map((value) =>
        Math.min(255, Math.max(0, Math.round(value))).toString(16).padStart(2, '0'),
      )
      .join('')
  );
}

function hue(r: number, g: number, b: number, max: number, delta: number) {
  if (!delta) return 0;
  const sector =
    max === r ? (g - b) / delta : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return (sector * 60 + 360) % 360;
}

/** Teinte en degrés, saturation et valeur de 0 à 1. */
export function hexToHsv(hex: string): Triple {
  const [r, g, b] = hexToRgb(hex).map((value) => value / 255) as Triple;
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  return [hue(r, g, b, max, delta), max ? delta / max : 0, max];
}

export function hsvToHex([h, s, v]: Triple) {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6;
    return (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255;
  };
  return rgbToHex([channel(5), channel(3), channel(1)]);
}

/** Teinte en degrés, saturation et luminosité en pourcentage. */
export function hexToHsl(hex: string): Triple {
  const [r, g, b] = hexToRgb(hex).map((value) => value / 255) as Triple;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;
  const s = delta ? delta / (1 - Math.abs(2 * l - 1)) : 0;
  return [Math.round(hue(r, g, b, max, delta)), Math.round(s * 100), Math.round(l * 100)];
}

export function hslToHex([h, s, l]: Triple) {
  const light = l / 100;
  const amplitude = (s / 100) * Math.min(light, 1 - light);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    return (light - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255;
  };
  return rgbToHex([channel(0), channel(8), channel(4)]);
}
