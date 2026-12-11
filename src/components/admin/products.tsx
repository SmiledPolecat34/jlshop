'use client';

import { useState } from 'react';
import Link from 'next/link';
import { catalog, useShop } from '@/commerce/store';
import { euros, products } from '@/commerce/data';
import { ProductImage } from '../shared';
import { Download } from 'lucide-react';
import { downloadCsv } from '@/commerce/csv';
import { FilterChips, Heading } from './heading';
import { PriceFields } from './price-fields';
import { previousPriceFor, type DiscountKind } from '@/commerce/discount';
import type { StoreConfig } from '@/commerce/config';
import { normalizeSearch } from '@/commerce/catalog-query';

export function Products({ config }: { config: StoreConfig }) {
  const overrides = useShop((state) => state.overrides);
  const suppliers = useShop((state) => state.suppliers);
  const save = useShop((state) => state.updateProducts);
  const [selected, setSelected] = useState(products[0].id);
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [only, setOnly] = useState<'' | 'promo' | 'soldOut' | 'orphan'>('');
  const items = catalog(overrides);
  const product = items.find((item) => item.id === selected)!;
  const search = normalizeSearch(query.trim());
  const soldOut = items.filter((item) => item.soldOut);
  const orphans = items.filter((item) => !item.supplier);
  const discounted = items.filter((item) => item.previousPrice);
  const scope = { '': items, promo: discounted, soldOut, orphan: orphans }[only];
  const filtered = scope.filter((item) =>
    normalizeSearch(item.name + ' ' + item.team).includes(search),
  );
  function discountAll(kind: DiscountKind, value: number) {
    save(
      Object.fromEntries(
        filtered.map((item) => [
          item.id,
          { previousPrice: previousPriceFor(item.price, kind, value), discountKind: kind },
        ]),
      ),
    );
    setMessage(`Réduction mise à jour sur ${filtered.length} produit(s).`);
  }
  function exportCatalog() {
    downloadCsv('catalogue-jlshop.csv', [
      ['Référence', 'Produit', 'Équipe', 'Prix (€)', 'Prix barré (€)', 'Fournisseur', 'Disponibilité'],
      ...filtered.map((item) => [
        item.id,
        item.name,
        item.team,
        item.price,
        item.previousPrice ?? '',
        suppliers.find((entry) => entry.id === item.supplier)?.name ?? '',
        item.soldOut ? 'En rupture' : 'Disponible',
      ]),
    ]);
  }
  return (
    <>
      <Heading
        title="Produits"
        eyebrow="Catalogue"
        metrics={[
          { label: 'Fiches', value: items.length },
          { label: 'En promo', value: discounted.length },
          { label: 'En rupture', value: soldOut.length },
          { label: 'Sans fournisseur', value: orphans.length },
        ]}
        actions={
          <button type="button" className="dash-button is-main" onClick={exportCatalog}>
            <Download size={17} aria-hidden="true" />
            Exporter en CSV
          </button>
        }
      >
        Prix, réductions, disponibilité et fournisseur de chaque fiche de démonstration.
      </Heading>
      <div className="order-layout">
        <div className="panel order-list">
          <FilterChips
            label="Filtrer le catalogue"
            value={only}
            onChange={setOnly}
            options={[
              { value: '', label: 'Tous', count: items.length },
              { value: 'promo', label: 'En promo', count: discounted.length },
              { value: 'soldOut', label: 'En rupture', count: soldOut.length },
              { value: 'orphan', label: 'Sans fournisseur', count: orphans.length },
            ]}
          />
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
              {item.soldOut && <span className="sold-out-tag">Rupture</span>}
            </button>
          ))}
        </div>
        <form
          key={JSON.stringify([
            selected,
            product.name,
            product.price,
            product.previousPrice,
            product.discountKind,
            product.supplier,
            Boolean(product.soldOut),
          ])}
          className="panel stack"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const name = String(data.get('name')).trim();
            if (!name) return;
            const price = Number(String(data.get('price')).replace(',', '.'));
            save({
              [selected]: {
                name,
                price,
                discountKind: data.get('discountKind') === 'percent' ? 'percent' : 'amount',
                previousPrice: previousPriceFor(
                  price,
                  data.get('discountKind') === 'percent' ? 'percent' : 'amount',
                  Number(String(data.get('discount')).replace(',', '.')),
                ),
                soldOut: data.get('soldOut') === 'on',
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
          <PriceFields
            price={product.price}
            previousPrice={product.previousPrice}
            discountKind={product.discountKind}
            promotions={config.features.promotions}
            count={filtered.length}
            onApplyAll={discountAll}
          />
          <label className="check">
            <input type="checkbox" name="soldOut" defaultChecked={product.soldOut} />
            En rupture de stock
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
