'use client';

import { useMemo, useState, type FocusEvent } from 'react';
import { ChevronsUpDown, Link2, Search } from 'lucide-react';
import type { Product } from '@/commerce/data';
import { useShop } from '@/commerce/store';
import { accessibleLabel } from '@/commerce/accessibility';

function Thumb({ product }: { product?: Product }) {
  return (
    <span className="picker-thumb" aria-hidden="true">
      {product?.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={product.image} alt="" loading="lazy" />
      )}
    </span>
  );
}

/**
 * Sélecteur de maillot avec recherche et vignette. Le lien vers la fiche
 * produit est déduit de l’identifiant : rien à saisir.
 */
export function ProductPicker({
  label,
  value,
  items,
  onChange,
  exclude,
  emptyLabel,
}: {
  label: string;
  value: string;
  items: Product[];
  onChange: (id: string) => void;
  exclude?: string;
  /** Si défini, propose une option « aucun produit ». */
  emptyLabel?: string;
}) {
  const config = useShop((state) => state.config);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = items.find((item) => item.id === value);
  const results = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return items
      .filter(
        (item) =>
          item.id !== exclude &&
          words.every((word) =>
            `${item.name} ${item.team} ${item.collection} ${item.league}`
              .toLowerCase()
              .includes(word),
          ),
      )
      .slice(0, 60);
  }, [items, query, exclude]);

  function choose(id: string) {
    onChange(id);
    setOpen(false);
    setQuery('');
  }
  function leave(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }

  return (
    <div
      className="picker"
      onBlur={leave}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(false);
      }}
    >
      <span className="picker-label">{label}</span>
      <button
        type="button"
        className="picker-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <Thumb product={selected} />
        <span className="picker-text">
          <strong>{selected ? selected.name : (emptyLabel ?? 'Choisir')}</strong>
          <small>
            <Link2 size={12} aria-hidden="true" />
            {selected ? '/produit/' + selected.id : 'Aucun lien'}
          </small>
        </span>
        <ChevronsUpDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="picker-panel">
          <label className="picker-search">
            <Search size={15} aria-hidden="true" />
            <input
              autoFocus
              type="search"
              placeholder="Rechercher un maillot, un club…"
              aria-label={accessibleLabel(config, 'pickerSearch') + ' — ' + label}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <ul role="listbox" aria-label={label}>
            {emptyLabel !== undefined && (
              <li>
                <button
                  type="button"
                  role="option"
                  aria-selected={!value}
                  onClick={() => choose('')}
                >
                  <Thumb />
                  <span className="picker-text">
                    <strong>{emptyLabel}</strong>
                  </span>
                </button>
              </li>
            )}
            {results.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={item.id === value}
                  onClick={() => choose(item.id)}
                >
                  <Thumb product={item} />
                  <span className="picker-text">
                    <strong>{item.name}</strong>
                    <small>
                      {item.team} · {item.collection}
                    </small>
                  </span>
                </button>
              </li>
            ))}
            {!results.length && (
              <li className="picker-empty">Aucun résultat.</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
