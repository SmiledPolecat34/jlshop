'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Plus, Search, ShoppingBag, Truck, X } from 'lucide-react';
import { useShop } from '@/commerce/store';
import { queryCatalog } from '@/commerce/catalog-query';
import { delivery, euros, total, type Product } from '@/commerce/data';
import { productSelections } from '@/commerce/store-content';
import { ProductImage } from '../shared';
import { accessibleLabel } from '@/commerce/accessibility';

export function ShopDialog({
  id,
  title,
  kicker,
  mode,
  close,
  children,
}: {
  id: string;
  title: string;
  kicker?: string;
  mode: 'search' | 'drawer';
  close: () => void;
  children: ReactNode;
}) {
  const config = useShop((state) => state.config);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    if (mode === 'search') element.querySelector('input')?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      element.close();
      document.body.style.overflow = previous;
    };
  }, [mode]);

  function dismiss() {
    dialog.current?.close();
    close();
  }

  return (
    <dialog
      id={id}
      ref={dialog}
      className={'shop-dialog ' + mode}
      aria-labelledby={id + '-title'}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <div className="dialog-content">
        <header className="spread">
          <div>
            {kicker && <p className="dialog-kicker">— {kicker}</p>}
            <h2
              id={id + '-title'}
              className={mode === 'search' ? 'sr-only' : undefined}
            >
              {title}
            </h2>
          </div>
          <button
            className="icon dialog-close"
            type="button"
            onClick={dismiss}
            aria-label={accessibleLabel(config, 'dialogClose')}
          >
            {mode === 'search' ? <span>Fermer</span> : <X size={20} />}
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

function ProductPreview({
  product,
  close,
}: {
  product: Product;
  close: () => void;
}) {
  return (
    <Link
      className="product-preview"
      onClick={close}
      href={'/produit/' + product.id}
    >
      <div className="preview-image">
        <ProductImage product={product} />
      </div>
      <span>
        <strong>{product.name}</strong>
        <small>{euros(product.price)}</small>
      </span>
    </Link>
  );
}

export function SearchOverlay({
  items,
  close,
}: {
  items: Product[];
  close: () => void;
}) {
  const config = useShop((state) => state.config);
  const [query, setQuery] = useState('');
  const featured = productSelections.bestsellers.flatMap(
    (id) => items.find((item) => item.id === id) ?? [],
  );
  const results = query.trim()
    ? queryCatalog(items, { q: query }, true).slice(0, 8)
    : featured;
  const popular = [...new Set(items.map((item) => item.team))]
    .slice(0, 6)
    .map((team) => ({
      label: team,
      href: '/catalogue?team=' + encodeURIComponent(team),
      product: items.find((item) => item.team === team),
    }));
  const collections = [
    { label: 'Rétro', href: '/catalogue?collection=R%C3%A9tro' },
    { label: 'Enfants', href: '/catalogue?collection=Enfants' },
  ];
  return (
    <ShopDialog
      id="header-search"
      title="Rechercher un maillot"
      mode="search"
      close={close}
    >
      <form className="overlay-search-form" action="/catalogue" role="search">
        <label className="search-input">
          <Search size={20} aria-hidden="true" />
          <input
            autoFocus
            aria-label={accessibleLabel(config, 'searchInput')}
            name="q"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Club, nation, rétro…"
            autoComplete="off"
          />
        </label>
        <button className="search-submit" aria-label={accessibleLabel(config, 'search')}>
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </form>
      <div className="search-overlay-body">
        <section>
          <h3>Populaires</h3>
          <div className="search-suggestions">
            {popular.map(({ label, href, product }) => (
              <Link key={label} onClick={close} href={href}>
                {product?.image ? (
                  <span className="chip-avatar" aria-hidden="true">
                    <Image
                      src={product.image}
                      alt=""
                      fill
                      sizes="28px"
                      unoptimized
                    />
                  </span>
                ) : null}
                {label}
              </Link>
            ))}
            {collections.map(({ label, href }) => (
              <Link key={label} onClick={close} href={href}>
                {label}
              </Link>
            ))}
          </div>
        </section>
        <section>
          <h3>{query.trim() ? 'Résultats' : 'Les plus vendus'}</h3>
          {results.length ? (
            <div className="search-preview-grid">
              {results.map((product) => (
                <ProductPreview
                  key={product.id}
                  product={product}
                  close={close}
                />
              ))}
            </div>
          ) : (
            <p>Aucun maillot correspondant.</p>
          )}
        </section>
      </div>
    </ShopDialog>
  );
}

export function CartOverlay({
  items,
  close,
  promotion,
  promotionsEnabled,
}: {
  items: Product[];
  close: () => void;
  promotion: string;
  promotionsEnabled: boolean;
}) {
  const cart = useShop((state) => state.cart);
  const config = useShop((state) => state.config);
  const quantity = useShop((state) => state.quantity);
  const price = total(cart);
  const shipping = delivery(price, promotionsEnabled);
  const featured = productSelections.bestsellers.flatMap(
    (id) => items.find((item) => item.id === id) ?? [],
  );
  return (
    <ShopDialog id="header-cart" title="Mon panier" close={close} mode="drawer">
      {promotion && (
        <p className="cart-shipping">
          <Truck size={18} /> {promotion}
        </p>
      )}
      {cart.length ? (
        <>
          <div className="drawer-lines">
            {cart.map((line) => (
              <article className="drawer-line" key={line.key}>
                <div>
                  <strong>{line.name}</strong>
                  <p>
                    Taille {line.size}
                    {line.printing && ' · ' + line.printing}
                  </p>
                  <div className="drawer-quantity">
                    <button
                      type="button"
                      aria-label={accessibleLabel(config, 'quantityMinus')}
                      onClick={() => quantity(line.key, line.quantity - 1)}
                    >
                      −
                    </button>
                    <output>{line.quantity}</output>
                    <button
                      type="button"
                      aria-label={accessibleLabel(config, 'quantityPlus')}
                      onClick={() => quantity(line.key, line.quantity + 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
                <strong>{euros(line.quantity * line.unitPrice)}</strong>
              </article>
            ))}
          </div>
          <div className="drawer-total spread">
            <span>Total estimé</span>
            <strong>{euros(price + shipping)}</strong>
          </div>
          <Link
            className="button dark drawer-cta"
            href="/panier"
            onClick={close}
          >
            Voir le panier
          </Link>
        </>
      ) : (
        <>
          <div className="drawer-empty">
            <span className="drawer-empty-icon">
              <ShoppingBag size={34} aria-hidden="true" />
            </span>
            <div>
              <h3>Panier vide</h3>
              <p>Ton panier est vide. Ton prochain maillot t’attend.</p>
              <Link
                className="button dark"
                href="/catalogue?tri=nouveau"
                onClick={close}
              >
                Voir les nouveautés <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="drawer-heading-row">
            <h3 className="drawer-heading">
              Les plus <span>vendus</span>
            </h3>
            <Link href="/catalogue" onClick={close}>
              Tout voir <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="drawer-best">
            {featured.map((product, index) => (
              <article key={product.id}>
                <div className="drawer-best-media">
                  <Link
                    href={'/produit/' + product.id}
                    onClick={close}
                    aria-label={product.name}
                  >
                    <ProductImage product={product} />
                  </Link>
                  <span className="drawer-rank" aria-hidden="true">
                    {index + 1}
                  </span>
                  <Link
                    className="drawer-add"
                    href={'/produit/' + product.id}
                    onClick={close}
                    aria-label={accessibleLabel(config, 'chooseSize') + ' : ' + product.name}
                  >
                    <Plus size={18} aria-hidden="true" />
                  </Link>
                </div>
                <Link
                  className="drawer-best-name"
                  href={'/produit/' + product.id}
                  onClick={close}
                >
                  {product.name}
                </Link>
                <strong>{euros(product.price)}</strong>
              </article>
            ))}
          </div>
        </>
      )}
    </ShopDialog>
  );
}
