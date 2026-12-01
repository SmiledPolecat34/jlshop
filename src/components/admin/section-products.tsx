'use client';

import { useState } from 'react';
import type { Product } from '@/commerce/data';
import { normalizeSearch } from '@/commerce/catalog-query';

export function SectionProducts({
  products,
  selected,
  onChange,
}: {
  products: Product[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const [query, setQuery] = useState('');
  const search = normalizeSearch(query.trim());
  const results = products.filter((product) =>
    normalizeSearch(product.name + ' ' + product.team).includes(search),
  );
  return (
    <fieldset className="cms-products">
      <legend>Produits affichés · {selected.length} sélectionné{selected.length > 1 ? 's' : ''}</legend>
      <label>
        Rechercher un produit
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nom, club ou pays" />
      </label>
      <div className="cms-product-list">
        {results.map((product) => (
          <label className="check" key={product.id}>
            <input
              type="checkbox"
              checked={selected.includes(product.id)}
              onChange={(event) =>
                onChange(event.target.checked
                  ? [...selected, product.id]
                  : selected.filter((id) => id !== product.id))
              }
            />
            {product.name}
          </label>
        ))}
        {!results.length && <p>Aucun produit trouvé.</p>}
      </div>
    </fieldset>
  );
}
