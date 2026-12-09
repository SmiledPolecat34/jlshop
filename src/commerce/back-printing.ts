/** Repères relatifs à la photo entière (0–1), indépendants du zoom et de l’écran.
 * Associer les réglages à la photo évite de les appliquer à une image remplacée.
 * Déclarer printedNumber pour une photo avec numéro, printedName pour un nom.
 */
export type BackPrinting = {
  printedName?: boolean;
  printedNumber?: boolean;
  x: number;
  nameY: number;
  numberY: number;
  belowY: number;
  textSize: number;
  numberSize: number;
  textWidth: number;
};

export const backPrintingByPhoto: Record<string, BackPrinting> = {
  // Entraînement : le mot FRANCE est déjà présent, le short reste hors du calque.
  '/images/wix-catalog/c2f3862cddb043a2183b32d9.webp': {
    printedName: true,
    x: 0.335, nameY: 0.15, numberY: 0.34, belowY: 0.49,
    textSize: 0.038, numberSize: 0.23, textWidth: 0.3,
  },
  '/images/wix-catalog/eb4ead6e8d62e95214157923.webp': {
    x: 0.5, nameY: 0.235, numberY: 0.405, belowY: 0.55,
    textSize: 0.045, numberSize: 0.27, textWidth: 0.38,
  },
  '/images/wix-catalog/4f4d8201d509ee9e98d77a73.webp': {
    x: 0.34, nameY: 0.345, numberY: 0.48, belowY: 0.60,
    textSize: 0.032, numberSize: 0.19, textWidth: 0.26,
  },
  '/images/wix-catalog/3aea9e5602f061bf1924a29a.webp': {
    x: 0.5, nameY: 0.30, numberY: 0.46, belowY: 0.60,
    textSize: 0.042, numberSize: 0.25, textWidth: 0.36,
  },
  '/images/wix-catalog/b890125850e61feab7104a74.webp': {
    x: 0.5, nameY: 0.31, numberY: 0.46, belowY: 0.59,
    textSize: 0.036, numberSize: 0.22, textWidth: 0.31,
  },
  '/images/wix-catalog/f9e7e7ab41596a9c6748fefb.webp': {
    printedName: true,
    x: 0.5, nameY: 0.23, numberY: 0.44, belowY: 0.59,
    textSize: 0.042, numberSize: 0.26, textWidth: 0.38,
  },
};
