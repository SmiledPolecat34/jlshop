import { backPhotos } from "./back-printing-data";

/**
 * Zone de flocage d'une photo de dos, en pixels de la photo : indépendante du
 * zoom et de l'écran. Les repères sont associés à la photo (et non au produit)
 * pour ne jamais les appliquer à une image remplacée.
 *
 * Seules les photos d'un dos vierge ont des repères. Les vues de face, les
 * maillots déjà floqués (y compris les montages avant / arrière) et toute photo
 * inconnue n'en ont pas : aucun aperçu n'y est dessiné. Une nouvelle photo de
 * dos doit donc être ajoutée à `back-printing-data.ts`.
 */
export type BackPrinting = {
  width: number;
  height: number;
  /** Centre horizontal du dos (le torse, sans les manches ni le short). */
  x: number;
  top: number;
  bottom: number;
  torso: number;
  /** Fond foncé : le flocage est dessiné en blanc. */
  dark: boolean;
  /** Une inscription occupe déjà la place du nom : seul le reste est simulé. */
  hasWordmark: boolean;
  /** Maillot de trois quarts : pente de son bas en degrés. */
  slope?: number;
  /** Maillot de trois quarts : hauteur de l'aisselle, en part de la hauteur du dos. */
  armpit?: number;
};

const photoId = /^\/images\/wix-catalog\/([0-9a-f]+)\.webp$/;

export function backPrinting(src: string): BackPrinting | null {
  const id = photoId.exec(src)?.[1];
  const values = id ? backPhotos[id] : undefined;
  if (!values) return null;
  const [width, height, x, top, bottom, torso, flags, slope, armpit] = values;
  return {
    width,
    height,
    x,
    top,
    bottom,
    torso,
    dark: (flags & 1) !== 0,
    hasWordmark: (flags & 2) !== 0,
    slope,
    armpit,
  };
}

/** Première photo de la galerie sur laquelle le flocage peut être simulé. */
export function backPhotoIndex(photos: readonly string[]) {
  return photos.findIndex((photo) => backPrinting(photo));
}

// Mesures de la police du flocage (Barlow Condensed 700), en centièmes de corps.
const capHeight = 0.71;
const letterSpacing = 0.04;
const advances: Record<string, number> = {
  A: 48,
  B: 47,
  C: 46,
  D: 48,
  E: 44,
  F: 42,
  G: 47,
  H: 48,
  I: 23,
  J: 45,
  K: 49,
  L: 43,
  M: 55,
  N: 51,
  O: 47,
  P: 47,
  Q: 46,
  R: 47,
  S: 44,
  T: 47,
  U: 48,
  V: 49,
  W: 69,
  X: 48,
  Y: 47,
  Z: 41,
  "1": 28,
  "4": 48,
  "7": 41,
  " ": 20,
  "-": 33,
  ".": 22,
  "'": 17,
};

/** Largeur d'une ligne pour un corps de 1. */
export function textWidth(text: string) {
  // Les accents ne changent pas la chasse d'une lettre.
  return [...text.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase()].reduce(
    (total, letter) => total + (advances[letter] ?? 45) / 100 + letterSpacing,
    0,
  );
}

/** Maillot de côté : décalage vers la gauche, en part de la largeur du dos (le flanc droit occupe la silhouette). */
const turnedShiftLeft = 0.07;

/** Maillot de côté : écart entre l'aisselle et le centre du numéro, en part de la hauteur du dos. */
const numberAboveArmpit = 0.11;

/** Un texte trop long rapetisse au plus à cette part de sa taille normale. */
export const minTextScale = 0.8;

type Layout = { name: string; number: string; below: string; scale: number };

/** Tailles et lignes de base des trois lignes du flocage sur une photo. */
export function flockLayout(
  place: BackPrinting,
  { name, number, below, scale }: Layout,
) {
  const height = place.bottom - place.top;
  /** Largeur du dos disponible, à l'écart des empiècements latéraux. */
  const maxWidth = place.torso * 0.82;
  const fullSize = Math.min(height * 0.085, place.torso * 0.17) * scale;
  // Nom et texte du bas ont toujours la même taille : si le plus long dépasse,
  // les deux diminuent un peu, puis seul le texte trop long est resserré.
  const widest = Math.max(textWidth(name), textWidth(below));
  const textSize = Math.max(
    fullSize * minTextScale,
    Math.min(fullSize, widest ? maxWidth / widest : fullSize),
  );
  const numberSize =
    Math.min(
      height * 0.31,
      (place.torso * 0.9) / Math.max(1.6, number.length * 0.55),
    ) * scale;
  // Positions en lignes de base : l'espace entre le nom et le numéro est
  // exactement celui entre le numéro et le texte du bas.
  const gap = height * 0.055;
  const nameY = place.top + height * 0.2 + (fullSize * capHeight) / 2;
  // Sous une inscription déjà imprimée, le numéro descend pour ne pas la couvrir.
  const numberY =
    nameY +
    gap +
    numberSize * capHeight +
    (place.hasWordmark ? height * 0.05 : 0);
  const belowY = numberY + gap + textSize * capHeight;
  // Maillot de côté : le bloc se cale sur l'aisselle de la photo, le numéro
  // centré un peu au-dessus (entre les omoplates), le nom juste sous le col.
  const shift =
    place.armpit === undefined
      ? 0
      : place.top +
        (place.armpit - numberAboveArmpit) * height -
        (numberY - (numberSize * capHeight) / 2);
  return {
    x: place.x - (place.slope === undefined ? 0 : place.torso * turnedShiftLeft),
    nameY: nameY + shift,
    numberY: numberY + shift,
    belowY: belowY + shift,
    textSize,
    numberSize,
    maxWidth,
  };
}

/** Resserrement d'une ligne sur un dos de trois quarts. */
const turnWidth = 0.9;

/**
 * Perspective d'une ligne centrée en (x, y) : elle prend la pente du maillot,
 * plus marquée vers le bas, et se resserre. Les verticales restent droites et le
 * centre de la ligne ne bouge pas.
 */
export function turnTransform(place: BackPrinting, x: number, y: number) {
  if (place.slope === undefined) return undefined;
  const depth = Math.min(
    1,
    Math.max(0, (y - place.top) / (place.bottom - place.top)),
  );
  const angle = Math.round(place.slope * (0.4 + 0.6 * depth) * 10) / 10;
  return `translate(${x} ${y}) skewY(${angle}) scale(${turnWidth} 1) translate(${-x} ${-y})`;
}

/**
 * Un texte qui dépasse encore est resserré en largeur (comme sur un vrai
 * flocage). Renvoie la largeur imposée, ou rien s'il tient.
 */
export function condensedWidth(text: string, size: number, maxWidth: number) {
  return textWidth(text) * size > maxWidth ? maxWidth : undefined;
}
