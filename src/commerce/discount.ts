export type DiscountKind = 'amount' | 'percent';

/** Prix barré correspondant à une réduction ; 0 quand il n'y en a pas. */
export function previousPriceFor(price: number, kind: DiscountKind, value: number): number {
  if (!(price > 0) || !(value > 0)) return 0;
  const previous =
    kind === 'amount' ? price + value : price / (1 - Math.min(value, 95) / 100);
  return Math.round(previous * 100) / 100;
}
