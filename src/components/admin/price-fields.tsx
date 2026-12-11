'use client';

/** Prix et réduction d'une fiche : la boutique affiche le prix barré et l'économie. */
import { useState } from 'react';
import Link from 'next/link';
import { euros } from '@/commerce/data';
import { previousPriceFor, savingLabel, type DiscountKind } from '@/commerce/discount';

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
  const [price, setPrice] = useState(String(savedPrice));
  /** Valeur à saisir pour retrouver un prix barré donné. */
  const valueFor = (base: number, was: number, unit: DiscountKind) =>
    was > base
      ? String(
          unit === 'amount'
            ? Math.round((was - base) * 100) / 100
            : Math.round((1 - base / was) * 1000) / 10,
        )
      : '';
  const [kind, setKind] = useState<DiscountKind>(discountKind ?? 'amount');
  const [value, setValue] = useState(() =>
    valueFor(savedPrice, previousPrice ?? 0, discountKind ?? 'amount'),
  );
  const [confirming, setConfirming] = useState(false);
  const current = toNumber(price);
  const previous = previousPriceFor(current, kind, toNumber(value));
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
              max={kind === 'percent' ? 95 : undefined}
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
                setValue(valueFor(current, previous, next));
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
          {previous ? (
            <>
              <strong>{euros(current)}</strong> <del>{euros(previous)}</del>{' '}
              <span>{savingLabel(current, previous, kind)}</span>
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
            : previous
              ? `Appliquer aux ${count} produits affichés`
              : `Retirer des ${count} produits affichés`}
        </button>
      </fieldset>
    </>
  );
}
