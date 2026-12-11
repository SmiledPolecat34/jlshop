import { euros } from './data';

export type DiscountKind = 'amount' | 'percent';

/** Prix barré correspondant à une réduction ; 0 quand il n'y en a pas. */
export function previousPriceFor(price: number, kind: DiscountKind, value: number): number {
  if (!(price > 0) || !(value > 0)) return 0;
  const previous =
    kind === 'amount' ? price + value : price / (1 - Math.min(value, 95) / 100);
  return Math.round(previous * 100) / 100;
}

/** Texte de la réduction, dans l'unité choisie pour la fiche. */
export function savingLabel(price: number, previous: number, kind: DiscountKind = 'amount'): string {
  return kind === 'percent'
    ? `−${Math.round((1 - price / previous) * 100)} %`
    : `−${euros(previous - price)}`;
}
