'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Search, ShoppingBag, Truck, X } from 'lucide-react';
import { useShop } from '@/commerce/store';
import { queryCatalog } from '@/commerce/catalog-query';
import { delivery, euros, total, type Product } from '@/commerce/data';
import { productSelections } from '@/commerce/store-content';
import { ProductImage } from '../shared';

export function ShopDialog({
  id,
  title,
  mode,
  close,
  children,
}: {
  id: string;
  title: string;
  mode: 'search' | 'drawer';
  close: () => void;
  children: ReactNode;
}) {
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
          <h2 id={id + '-title'}>{title}</h2>
          <button
            className="icon dialog-close"
            type="button"
            onClick={dismiss}
            aria-label="Fermer"
          >
            <X size={20} />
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
  const [query, setQuery] = useState('');
  const featured = productSelections.bestsellers.flatMap(
    (id) => items.find((item) => item.id === id) ?? [],
  );
  const results = query.trim()
    ? queryCatalog(items, { q: query }, true).slice(0, 6)
    : featured;
  const suggestions = [...new Set(items.map((item) => item.team))].slice(0, 6);
  return (
    <ShopDialog
      id="header-search"
      title="Rechercher un maillot"
      mode="search"
      close={close}
    >
      <form className="overlay-search-form" action="/catalogue" role="search">
        <label className="search-input">
          <Search size={19} />
          <input
            autoFocus
            aria-label="Rechercher un produit"
            name="q"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Club, pays, maillot…"
          />
        </label>
        <button className="button dark">Rechercher</button>
      </form>
      <div className="search-overlay-body">
        <section>
          <h3>Explorer par équipe</h3>
          <div className="search-suggestions">
            {suggestions.map((team) => (
              <Link
                key={team}
                onClick={close}
                href={'/catalogue?team=' + encodeURIComponent(team)}
              >
                {team}
              </Link>
            ))}
          </div>
        </section>
        <section>
          <h3>{query.trim() ? 'Résultats' : 'À découvrir'}</h3>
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
                      aria-label="Diminuer la quantité"
                      onClick={() => quantity(line.key, line.quantity - 1)}
                    >
                      −
                    </button>
                    <output>{line.quantity}</output>
                    <button
                      type="button"
                      aria-label="Augmenter la quantité"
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
            <ShoppingBag size={26} />
            <h3>Ton panier est vide</h3>
            <Link
              className="button dark"
              href="/catalogue?tri=nouveau"
              onClick={close}
            >
              Voir les nouveautés
            </Link>
          </div>
          <h3 className="drawer-heading">Les favoris des supporters</h3>
          <div className="stack">
            {featured.map((product) => (
              <ProductPreview
                key={product.id}
                product={product}
                close={close}
              />
            ))}
          </div>
        </>
      )}
    </ShopDialog>
  );
}
