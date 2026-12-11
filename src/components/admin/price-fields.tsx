'use client';

/** Prix et réduction d'une fiche : la boutique affiche le prix barré et l'économie. */
import { useState } from 'react';
import Link from 'next/link';
import { euros } from '@/commerce/data';
import { applyDiscount, savingLabel, type DiscountKind } from '@/commerce/discount';

const toNumber = (value: string) => Number(value.replace(',', '.')) || 0;

export function PriceFields({
  price: savedPrice,
  previousPrice,
  discountKind,
  promotions,
  count,
  onApplyAll,
}: {
  price: number;
  previousPrice?: number;
  discountKind?: DiscountKind;
  promotions: boolean;
  count: number;
  onApplyAll: (kind: DiscountKind, value: number) => void;
}) {
  const reduced = previousPrice && previousPrice > savedPrice ? previousPrice : 0;
  const [price, setPrice] = useState(String(reduced || savedPrice));
  /** Valeur à saisir pour passer du prix de départ au prix payé. */
  const valueFor = (base: number, paid: number, unit: DiscountKind) =>
    base > paid
      ? String(
          unit === 'amount'
            ? Math.round((base - paid) * 100) / 100
            : Math.round((1 - paid / base) * 10000) / 100,
        )
      : '';
  const [kind, setKind] = useState<DiscountKind>(discountKind ?? 'amount');
  const [value, setValue] = useState(() =>
    valueFor(reduced, savedPrice, discountKind ?? 'amount'),
  );
  const [confirming, setConfirming] = useState(false);
  const base = toNumber(price);
  const result = applyDiscount(base, kind, toNumber(value));
  return (
    <>
      <label>
        Prix en euros
        <input
          name="price"
          type="number"
          step=".01"
          min="0"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          required
        />
      </label>
      <fieldset className="discount-fields">
        <legend>Réduction</legend>
        <div className="discount-row">
          <label>
            Montant de la réduction
            <input
              name="discount"
              type="number"
              step=".01"
              min="0"
              max={kind === 'percent' ? 95 : Math.max(0, Math.round((base - 0.01) * 100) / 100)}
              value={value}
              placeholder="Aucune"
              onChange={(event) => {
                setValue(event.target.value);
                setConfirming(false);
              }}
            />
          </label>
          <label>
            Affichée en
            <select
              name="discountKind"
              value={kind}
              onChange={(event) => {
                const next = event.target.value as DiscountKind;
                // La réduction reste la même, seule son écriture change.
                setValue(valueFor(base, result.price, next));
                setKind(next);
                setConfirming(false);
              }}
            >
              <option value="amount">€</option>
              <option value="percent">%</option>
            </select>
          </label>
        </div>
        <p className="discount-preview" aria-live="polite">
          {result.previousPrice ? (
            <>
              Prix payé : <strong>{euros(result.price)}</strong> <del>{euros(base)}</del>{' '}
              <span>{savingLabel(result.price, base, kind)}</span>
            </>
          ) : (
            'Aucune réduction : seul le prix est affiché.'
          )}
        </p>
        {!promotions && (
          <p className="muted">
            Les promotions sont désactivées, la réduction reste masquée.{' '}
            <Link className="text-link" href="/admin/settings/storefront?onglet=fonctionnalites">
              Les activer
            </Link>
          </p>
        )}
        <button
          type="button"
          className="button"
          disabled={!count}
          onClick={() => {
            if (!confirming) return setConfirming(true);
            setConfirming(false);
            onApplyAll(kind, toNumber(value));
          }}
        >
          {confirming
            ? `Confirmer pour ${count} produit(s)`
            : result.previousPrice
              ? `Appliquer aux ${count} produits affichés`
              : `Retirer des ${count} produits affichés`}
        </button>
      </fieldset>
    </>
  );
}
