import { euros } from './data';

export type DiscountKind = 'amount' | 'percent';

const cents = (value: number) => Math.round(value * 100) / 100;

/**
 * Déduit la réduction du prix de départ : le client paie `price`, le prix de
 * départ est barré. Sans réduction, `previousPrice` vaut 0.
 */
export function applyDiscount(base: number, kind: DiscountKind, value: number) {
  if (!(base > 0) || !(value > 0)) return { price: base, previousPrice: 0 };
  const reduced = kind === 'amount' ? base - value : base * (1 - Math.min(value, 95) / 100);
  const price = Math.max(0.01, cents(reduced));
  return price < base ? { price, previousPrice: base } : { price: base, previousPrice: 0 };
}

/** Texte de la réduction, dans l'unité choisie pour la fiche. */
export function savingLabel(price: number, previous: number, kind: DiscountKind = 'amount'): string {
  return kind === 'percent'
    ? `−${Math.round((1 - price / previous) * 100)} %`
    : `−${euros(previous - price)}`;
}
