'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'next/navigation';
import { Heart, Search, SlidersHorizontal } from 'lucide-react';
import { useShop } from '@/commerce/store';
import { catalogDimensions, queryCatalog } from '@/commerce/catalog-query';
import { euros, type Product } from '@/commerce/data';
import type { StoreConfig } from '@/commerce/config';
import { ProductImage } from '../shared';
import { Crumb } from './chrome';
import { CountryPicker } from './countries';
import { CatalogChoice } from './catalog-choice';
import { CatalogFacet } from './catalog-facet';

const facetOrder = [
  'collection',
  'league',
  'team',
  'category',
  'sizes',
  'price',
] as const;

const sortOptions = [
  { value: '', label: 'Popularité' },
  { value: 'nouveau', label: 'Nouveautés' },
  { value: 'prix-asc', label: 'Prix croissant' },
  { value: 'prix-desc', label: 'Prix décroissant' },
];

export function FavoriteButton({ product }: { product: Product }) {
  const favorite = useShop((state) => state.favorites.includes(product.id));
  const toggle = useShop((state) => state.favorite);
  const [toast, setToast] = useState<{
    added: boolean;
    top: number;
    right: number;
  } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);
  return (
    <>
      <button
        className={'icon heart ' + (favorite ? 'active' : '')}
        aria-label={
          (favorite ? 'Retirer des favoris : ' : 'Ajouter aux favoris : ') +
          product.name
        }
        aria-pressed={favorite}
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          setToast({
            added: !favorite,
            top: rect.bottom + 10,
            right: Math.max(8, window.innerWidth - rect.right),
          });
          toggle(product.id);
        }}
        type="button"
      >
        <Heart size={18} />
      </button>
      {toast &&
        createPortal(
          <div
            className={'fav-toast' + (toast.added ? '' : ' removed')}
            role="status"
            style={{ top: toast.top, right: toast.right }}
          >
            {toast.added ? (
              <>
                Ajouté à vos favoris <Link href="/favoris">Voir mes favoris</Link>
              </>
            ) : (
              'Retiré de vos favoris'
            )}
          </div>,
          document.body,
        )}
    </>
  );
}

function ProductCard({
  product,
  config,
  eager,
}: {
  product: Product;
  config: StoreConfig;
  eager: boolean;
}) {
  return (
    <article className="product-card">
      <div className="card-media">
        <Link href={'/produit/' + product.id} aria-label={product.name}>
          <ProductImage product={product} priority={eager} />
        </Link>
        {product.badge && <span className="badge">{product.badge}</span>}
        {config.features.favorites && <FavoriteButton product={product} />}
      </div>
      <div className="card-info">
        <p className="eyebrow">{product.team}</p>
        <Link href={'/produit/' + product.id}>{product.name}</Link>
        <div className="price">
          {euros(product.price)}{' '}
          {config.features.promotions && product.previousPrice && (
            <del>{euros(product.previousPrice)}</del>
          )}
        </div>
        {product.imageIllustrative && (
          <small className="photo-note">Photo d’illustration</small>
        )}
      </div>
    </article>
  );
}

export function ProductGrid({
  items,
  config,
  eager = false,
}: {
  items: Product[];
  config: StoreConfig;
  eager?: boolean;
}) {
  return (
    <div className="product-grid">
      {items.map((product, index) => (
        <ProductCard
          key={product.id}
          product={product}
          config={config}
          eager={eager && index < 4}
        />
      ))}
    </div>
  );
}

export function Catalog({
  config,
  items,
}: {
  config: StoreConfig;
  items: Product[];
}) {
  const search = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filters = Object.fromEntries(search);
  function filter(key: string, value: string) {
    const query = new URLSearchParams(location.search);
    if (value) query.set(key, value);
    else query.delete(key);
    window.history.replaceState(
      null,
      '',
      '/catalogue' + (query.size ? '?' + query.toString() : ''),
    );
  }
  const dimensions = catalogDimensions(items);
  const nations =
    filters.collection === 'Nations' || filters.league === 'Sélections';
  const effective =
    filters.collection === 'Nations'
      ? { ...filters, collection: '', league: filters.league || 'Sélections' }
      : filters;
  const shown = queryCatalog(items, effective, config.features.search);
  const activeFilters = dimensions.filter(({ key }) => filters[key]).length;
  return (
    <div className="wrap inner-page catalog-page">
      <Crumb>Catalogue</Crumb>
      <h1>
        {(nations ? 'Maillots des nations' : '') ||
          filters.collection ||
          filters.league ||
          filters.category ||
          (filters.tri === 'nouveau' ? 'Nouveautés' : 'Tous les maillots')}
      </h1>
      {nations && (
        <CountryPicker
          items={items.filter((item) => item.league === 'Sélections')}
          selected={filters.team ?? ''}
          onSelect={(team) => filter('team', team)}
        />
      )}
      <div className="catalog-layout">
        <div className="catalog-controls">
          {config.features.search && (
            <label className="search-input">
              <Search size={18} />
              <input
                type="search"
                aria-label="Rechercher dans le catalogue"
                placeholder="Chercher un maillot…"
                value={filters.q ?? ''}
                onChange={(event) => filter('q', event.target.value)}
              />
            </label>
          )}
          <button
            type="button"
            className="button outline filter-toggle"
            aria-expanded={filtersOpen}
            aria-controls="catalog-filters"
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            <SlidersHorizontal size={17} /> Filtres{' '}
            {activeFilters > 0 && <span>({activeFilters})</span>}
          </button>
          <CatalogChoice
            sort
            label="Trier"
            value={filters.tri ?? ''}
            options={sortOptions}
            onChange={(value) => filter('tri', value)}
          />
        </div>
        <aside
          className={'filters ' + (filtersOpen ? 'filters-open' : '')}
          id="catalog-filters"
          aria-labelledby="catalog-facets-title"
        >
          <div className="filters-head">
            <h2 id="catalog-facets-title">Affiner la sélection</h2>
            {activeFilters > 0 && (
              <button
                type="button"
                className="filters-reset"
                onClick={() =>
                  window.history.replaceState(null, '', '/catalogue')
                }
              >
                Réinitialiser
              </button>
            )}
          </div>
          {facetOrder.map((key) => {
            const dimension = dimensions.find((entry) => entry.key === key);
            if (!dimension) return null;
            const chips = key === 'sizes' || key === 'price';
            const count = (value: string) =>
              queryCatalog(
                items,
                { ...effective, [key]: value },
                config.features.search,
              ).length;
            return (
              <CatalogFacet
                key={key}
                label={dimension.label}
                value={filters[key] ?? ''}
                chips={chips}
                scroll={key === 'team'}
                onChange={(value) => filter(key, value)}
                options={[
                  ...(chips
                    ? []
                    : [{ value: '', label: 'Tout', count: count('') }]),
                  ...dimension.options.map((value) => ({
                    value,
                    label: value + (key === 'price' ? ' €' : ''),
                    count: count(value),
                  })),
                ]}
              />
            );
          })}
        </aside>
        <div className="catalog-results">
          <p className="result-count" role="status">
            {shown.length} article(s)
          </p>
          {activeFilters > 0 && (
            <div className="active-filters" aria-label="Filtres actifs">
              {dimensions
                .filter(({ key }) => filters[key])
                .map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => filter(key, '')}
                    aria-label={'Supprimer le filtre ' + label}
                  >
                    {filters[key]}
                    {key === 'price' && ' € max.'}{' '}
                    <span aria-hidden="true">×</span>
                  </button>
                ))}
            </div>
          )}
          {shown.length ? (
            <ProductGrid items={shown} config={config} eager />
          ) : (
            <div className="empty">
              <p>Aucun résultat pour cette recherche.</p>
              <button
                className="button outline"
                onClick={() =>
                  window.history.replaceState(null, '', '/catalogue')
                }
              >
                Voir tout le catalogue
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
