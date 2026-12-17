import { products, type CartLine } from './data';

/** Nombre de maillots dans le panier à partir duquel le flocage est offert. */
export const flockOfferFrom = 3;

const jerseyCategories = new Set(['Maillots', 'Kits enfant']);
const categories = new Map(products.map((item) => [item.id, item.category]));

export const isJersey = (productId: string) =>
  jerseyCategories.has(categories.get(productId) ?? '');

export const jerseyCount = (lines: CartLine[]) =>
  lines.reduce(
    (sum, line) => sum + (isJersey(line.product) ? line.quantity : 0),
    0,
  );

/** Suppléments de flocage d'une ligne (nom, numéro, texte), pour une pièce. */
export const lineFees = (line: CartLine) =>
  Math.round(
    (line.options ?? []).reduce((sum, option) => sum + (option.fee ?? 0), 0) * 100,
  ) / 100;

/**
 * Flocage offert dès 3 maillots : le supplément de chaque ligne est retiré du
 * prix unitaire (et remis si le panier repasse sous le seuil ou si l'offre est désactivée dans l'administration). Sans effet sur
 * les lignes qui n'ont pas de flocage.
 */
export function applyFlockOffer(lines: CartLine[], enabled = true): CartLine[] {
  const offered = enabled && jerseyCount(lines) >= flockOfferFrom;
  return lines.map((line) => {
    const fees = lineFees(line);
    if (!fees || Boolean(line.flockOffered) === offered) return line;
    const base = line.unitPrice - (line.flockOffered ? 0 : fees);
    return {
      ...line,
      flockOffered: offered,
      unitPrice: Math.round((base + (offered ? 0 : fees)) * 100) / 100,
    };
  });
}
