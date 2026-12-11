import { backPhotos } from './back-printing-data';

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
};

const photoId = /^\/images\/wix-catalog\/([0-9a-f]+)\.webp$/;

export function backPrinting(src: string): BackPrinting | null {
  const id = photoId.exec(src)?.[1];
  const values = id ? backPhotos[id] : undefined;
  if (!values) return null;
  const [width, height, x, top, bottom, torso, flags] = values;
  return {
    width,
    height,
    x,
    top,
    bottom,
    torso,
    dark: (flags & 1) !== 0,
    hasWordmark: (flags & 2) !== 0,
  };
}

/** Première photo de la galerie sur laquelle le flocage peut être simulé. */
export function backPhotoIndex(photos: readonly string[]) {
  return photos.findIndex((photo) => backPrinting(photo));
}

type Layout = { name: string; number: string; below: string; scale: number };

/** Tailles et positions des trois lignes du flocage sur une photo. */
export function flockLayout(
  place: BackPrinting,
  { name, number, below, scale }: Layout,
) {
  const height = place.bottom - place.top;
  const longest = Math.max(4, name.length, below.length);
  // Le texte le plus long tient dans le dos, même en grande taille (× 1,2).
  const textSize =
    Math.min(height * 0.066, (place.torso * 0.92) / (longest * 0.62 * 1.2)) *
    scale;
  const numberSize =
    Math.min(
      height * 0.25,
      (place.torso * 0.9) / Math.max(1.4, number.length * 0.55),
    ) * scale;
  // Même écart entre le bas du nom et le haut du numéro, puis entre le bas du
  // numéro et le haut du texte (hauteur des majuscules ≈ 0,7 × la taille).
  const gap = height * 0.045;
  const nameY = place.top + height * 0.21;
  // Sous une inscription déjà imprimée, le numéro descend pour ne pas la couvrir.
  const numberY =
    nameY +
    (textSize * 0.7) / 2 +
    gap +
    (numberSize * 0.7) / 2 +
    (place.hasWordmark ? height * 0.06 : 0);
  const belowY = numberY + (numberSize * 0.7) / 2 + gap + (textSize * 0.7) / 2;
  return { x: place.x, nameY, numberY, belowY, textSize, numberSize };
}
