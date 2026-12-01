'use client';

import { useState } from 'react';
import Link from 'next/link';
import { catalog, useShop } from '@/commerce/store';
import { euros, products } from '@/commerce/data';
import { ProductImage } from '../shared';
import { Heading } from './heading';
import type { StoreConfig } from '@/commerce/config';
import { normalizeSearch } from '@/commerce/catalog-query';

export function Products({ config }: { config: StoreConfig }) {
  const overrides = useShop((state) => state.overrides);
  const suppliers = useShop((state) => state.suppliers);
  const save = useShop((state) => state.updateProducts);
  const [selected, setSelected] = useState(products[0].id);
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const items = catalog(overrides);
  const product = items.find((item) => item.id === selected)!;
  const search = normalizeSearch(query.trim());
  const filtered = items.filter((item) =>
    normalizeSearch(item.name + ' ' + item.team).includes(search),
  );
  return (
    <>
      <Heading title="Produits">
        Modifier les données de démonstration du catalogue.
      </Heading>
      <div className="order-layout">
        <div className="panel order-list">
          <label>
            Rechercher un produit
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Nom, club ou pays"
            />
          </label>
          <p className="muted">{filtered.length} produit(s)</p>
          {!filtered.length && <p>Aucun produit trouvé.</p>}
          {filtered.map((item) => (
            <button
              key={item.id}
              className={'order-row ' + (item.id === selected ? 'active' : '')}
              onClick={() => {
                setSelected(item.id);
                setMessage('');
              }}
            >
              <strong>{item.name}</strong>
              <span>{euros(item.price)}</span>
            </button>
          ))}
        </div>
        <form
          key={JSON.stringify([
            selected,
            product.name,
            product.price,
            product.supplier,
          ])}
          className="panel stack"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const name = String(data.get('name')).trim();
            if (!name) return;
            save({
              [selected]: {
                name,
                price: Number(String(data.get('price')).replace(',', '.')),
                ...(config.features.suppliers
                  ? { supplier: String(data.get('supplier') ?? '') }
                  : {}),
              },
            });
            setMessage('Produit enregistré.');
          }}
        >
          <h2>Modifier le produit</h2>
          <div className="assistant-image">
            <ProductImage product={product} />
          </div>
          <label>
            Nom du produit
            <input name="name" defaultValue={product.name} required />
          </label>
          {config.features.suppliers && (
            <label>
              Fournisseur associé
              <select name="supplier" defaultValue={product.supplier}>
                <option value="">Aucun fournisseur</option>
                {suppliers
                  .filter((item) => !item.archived)
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
              </select>
            </label>
          )}
          <label>
            Prix en euros
            <input
              name="price"
              type="number"
              step=".01"
              min="0"
              defaultValue={product.price}
              required
            />
          </label>
          <button className="button dark">Enregistrer le produit</button>
          <Link className="text-link" href={'/produit/' + selected}>
            Voir la fiche produit
          </Link>
          {message && (
            <p className="notice" role="status">
              {message}
            </p>
          )}
        </form>
      </div>
    </>
  );
}
