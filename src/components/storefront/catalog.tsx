'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'next/navigation';
import { Heart, Search, SlidersHorizontal } from 'lucide-react';
import { useShop } from '@/commerce/store';
import { catalogDimensions, queryCatalog } from '@/commerce/catalog-query';
import { euros, type Product } from '@/commerce/data';
import type { StoreConfig } from '@/commerce/config';
import { accessibleLabel } from '@/commerce/accessibility';
import { ProductImage } from '../shared';
import { Crumb } from './chrome';
import { CountryPicker } from './countries';
import { CatalogChoice } from './catalog-choice';
import { CatalogFacet } from './catalog-facet';
import { nationRegions } from '@/commerce/store-content';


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
  const config = useShop((state) => state.config);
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
          accessibleLabel(config, favorite ? 'favoriteRemove' : 'favoriteAdd') + ' : ' +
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
                Ajouté à vos favoris{' '}
                <Link href="/favoris">Voir mes favoris</Link>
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
  items: allItems,
}: {
  config: StoreConfig;
  items: Product[];
}) {
  const search = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersPanel = useRef<HTMLElement>(null);
  const filtersToggle = useRef<HTMLButtonElement>(null);
  const [pages, setPages] = useState({ key: '', count: 1 });
  const filters = Object.fromEntries(search);
  const catalogSelection = config.catalogSelections[filters.collection ?? ''];
  const items = catalogSelection?.productIds
    ? allItems.filter((item) => catalogSelection.productIds!.includes(item.id))
    : allItems;
  function filter(key: string, value: string) {
    const query = new URLSearchParams(location.search);
    if (key === 'collection') {
      query.delete('league');
      query.delete('team');
      query.delete('region');
    }
    if (key === 'league') {
      query.delete('team');
      query.delete('region');
    }
    if (key === 'team' && value) {
      const selectedLeague = query.get('league');
      if (selectedLeague && !items.some((item) => item.team === value && item.league === selectedLeague))
        query.delete('league');
      query.delete('region');
    }
    if (value) query.set(key, value);
    else query.delete(key);
    window.history.replaceState(
      null,
      '',
      '/catalogue' + (query.size ? '?' + query.toString() : ''),
    );
  }
  const nations =
    filters.collection === 'Nations' || filters.league === 'Sélections';
  const effective =
    filters.collection === 'Nations'
      ? { ...filters, collection: '', league: 'Sélections' }
      : filters;
  const collectionItems = filters.collection === 'Nations'
    ? items.filter((item) => item.league === 'Sélections')
    : filters.collection
      ? items.filter((item) => item.collection === filters.collection)
      : items;
  const dimensions = catalogDimensions(allItems).map((dimension) =>
    dimension.key === 'collection'
      ? dimension
      : catalogDimensions(collectionItems).find((entry) => entry.key === dimension.key)!,
  );
  const shown = queryCatalog(items, effective, config.features.search);
  const activeDimensions = dimensions.filter(
    ({ key }) => filters[key] && !(key === 'league' && filters.collection === 'Nations'),
  );
  const activeFilters = activeDimensions.length;
  const filterKey = search.toString();
  const pageCount = pages.key === filterKey ? pages.count : 1;
  const pageSize = catalogSelection?.pageSize ?? config.catalogPageSize;
  const visible = shown.slice(0, pageCount * pageSize);

  function setMobileFilters(open: boolean) {
    setFiltersOpen(open);
    requestAnimationFrame(() => {
      if (!window.matchMedia('(max-width: 760px)').matches) return;
      const panel = filtersPanel.current;
      const header = document.querySelector<HTMLElement>('.shop-header');
      const top = header
        ? header.offsetHeight +
          Math.min(0, Number.parseFloat(getComputedStyle(header).top) || 0) +
          8
        : 8;
      panel?.style.setProperty('--filters-sticky-top', top + 'px');
      const element = open ? panel : filtersToggle.current;
      if (!element) return;
      if (open)
        panel
          ?.querySelector<HTMLButtonElement>('.filters-close')
          ?.focus({ preventScroll: true });
      else element.focus({ preventScroll: true });
      window.scrollTo({
        top: window.scrollY + element.getBoundingClientRect().top - top,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
      });
    });
  }
  const title =
    (nations ? 'Maillots des nations' : '') ||
    filters.collection ||
    filters.league ||
    filters.category ||
    (filters.tri === 'nouveau' ? 'Nouveautés' : 'Tous les maillots');
  return (
    <div className="wrap inner-page catalog-page">
      <Crumb trail={title === 'Tous les maillots' ? [] : [['Catalogue', '/catalogue']]}>
        {title === 'Tous les maillots' ? 'Catalogue' : title}
      </Crumb>
      <h1>{title}</h1>
      {nations && (
        <CountryPicker
          config={config}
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
                aria-label={accessibleLabel(config, 'catalogSearch')}
                placeholder="Chercher un maillot…"
                value={filters.q ?? ''}
                onChange={(event) => filter('q', event.target.value)}
              />
            </label>
          )}
          <button
            type="button"
            className="button outline filter-toggle"
            ref={filtersToggle}
            aria-expanded={filtersOpen}
            aria-controls="catalog-filters"
            onClick={() => setMobileFilters(!filtersOpen)}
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
          ref={filtersPanel}
          aria-labelledby="catalog-facets-title"
        >
          <div className="filters-head">
            <h2 id="catalog-facets-title">Affiner la sélection</h2>
            <button
              type="button"
              className="filters-close"
              onClick={() => setMobileFilters(false)}
            >
              Fermer les filtres
            </button>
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
            if (key === 'league' && nations) return null;
            const dimension = dimensions.find((entry) => entry.key === key);
            if (!dimension) return null;
            const chips = key === 'sizes' || key === 'price';
            const count = (value: string) =>
              queryCatalog(
                items,
                { ...effective, [key]: value, tri: '' },
                config.features.search,
              ).length;
            return (
              <CatalogFacet
                key={key}
                facetKey={key}
                defaultOpen={key === 'collection' || key === 'league'}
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
                    ...(key === 'team' ? {
                      group: (() => {
                        const region = Object.entries(nationRegions).find(([, teams]) => teams.includes(value))?.[0];
                        if (region) return 'Sélections · ' + region;
                        return 'Clubs · ' + (items.find((item) => item.team === value)?.league ?? 'Autres');
                      })(),
                    } : {}),
                  })).sort((a, b) => key === 'team'
                    ? (a.group ?? '').localeCompare(b.group ?? '', 'fr') || a.label.localeCompare(b.label, 'fr')
                    : 0),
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
            <div className="active-filters" aria-label={accessibleLabel(config, 'activeFilters')}>
              {activeDimensions
                .map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => filter(key, '')}
                    aria-label={accessibleLabel(config, 'removeFilter') + ' ' + label}
                  >
                    {filters[key]}
                    {key === 'price' && ' € max.'}{' '}
                    <span aria-hidden="true">×</span>
                  </button>
                ))}
            </div>
          )}
          {shown.length ? (
            <>
              <ProductGrid items={visible} config={config} eager />
              {shown.length > pageSize && (
                <div className="load-more">
                  <p>
                    Vous avez vu <b>{visible.length}</b> maillots sur{' '}
                    <b>{shown.length}</b>
                  </p>
                  <span
                    className="load-more-bar"
                    role="progressbar"
                    aria-label={accessibleLabel(config, 'catalogProgress')}
                    aria-valuemin={0}
                    aria-valuemax={shown.length}
                    aria-valuenow={visible.length}
                  >
                    <i
                      style={{
                        width: (visible.length / shown.length) * 100 + '%',
                      }}
                    />
                  </span>
                  {visible.length < shown.length && (
                    <button
                      type="button"
                      className="button dark"
                      onClick={() =>
                        setPages({ key: filterKey, count: pageCount + 1 })
                      }
                    >
                      Voir plus de maillots
                    </button>
                  )}
                </div>
              )}
            </>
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
