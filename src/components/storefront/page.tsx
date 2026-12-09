'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { ChevronRight, Heart } from 'lucide-react';
import type { Product } from '@/commerce/data';
import type { StoreConfig } from '@/commerce/config';
import { useShop } from '@/commerce/store';
import { Crumb } from './chrome';
import { Home } from './home';
import { ProductGrid, Catalog } from './catalog';
import { ProductPage } from './product';
import { Basket, Tracking } from './checkout';
import { PhotoCredits } from './photo-credits';
import { LegalNotice, SizeGuide } from './info-pages';
import { AccountPage } from './account';
import { DocPage, docSlugs } from './doc-pages';
import { ChatPage } from './chat';

/**
 * Contenu d'une page de la boutique. Partagé par le site et par l'aperçu de
 * l'administration, pour que les deux affichent exactement la même chose.
 */
export function StorePage({
  path,
  config,
  items,
}: {
  path: string;
  config: StoreConfig;
  items: Product[];
}) {
  const favorites = useShop((state) => state.favorites);
  const product = items.find((item) => path === 'produit/' + item.id);
  let page: ReactNode = <Home config={config} items={items} />;
  if (product)
    page = (
      <ProductPage
        key={product.id}
        product={product}
        config={config}
        items={items}
      />
    );
  if (path === 'catalogue') page = <Catalog config={config} items={items} />;
  if (path === 'panier' || path === 'commande')
    page = (
      <Basket config={config} checkout={path === 'commande'} items={items} />
    );
  if (path === 'suivi') page = <Tracking config={config} />;
  if (path === 'credits-photos') page = <PhotoCredits />;
  if (path === 'compte' || path.startsWith('compte/'))
    page = <AccountPage path={path} config={config} />;
  if (docSlugs.includes(path)) page = <DocPage slug={path} config={config} />;
  if (path === 'chat') page = <ChatPage config={config} />;
  if (path === 'guide-des-tailles') page = <SizeGuide />;
  if (path === 'mentions-legales') page = <LegalNotice config={config} />;
  if (path === 'favoris')
    page = (
      <div className="wrap inner-page favorites-page">
        <Crumb>Favoris</Crumb>
        <h1>Favoris</h1>
        {!config.features.favorites ? (
          <p>Les favoris sont désactivés.</p>
        ) : favorites.length ? (
          <ProductGrid
            items={items.filter((item) => favorites.includes(item.id))}
            config={config}
          />
        ) : (
          <div className="empty favorites-empty">
            <Heart size={27} aria-hidden="true" />
            <strong>Tu n’as pas encore de favoris.</strong>
            <p>Ajoute un maillot avec le cœur pour le retrouver ici.</p>
            <Link className="button dark" href="/catalogue">
              Explorer la boutique
            </Link>
          </div>
        )}
      </div>
    );
  if (path === 'demo')
    page = (
      <div className="wrap inner-page narrow">
        <Crumb>Démonstration</Crumb>
        <h1>Démo {config.name}</h1>
        <div className="stack">
          {[
            ['/', 'Boutique'],
            ['/admin/commandes', 'Gestion des commandes'],
            ...(config.features.suppliers
              ? [['/admin/fournisseurs', 'Gestion des fournisseurs']]
              : []),
            ...(config.features.tracking
              ? [['/admin/expeditions', 'Rapprochement des bordereaux']]
              : []),
            ...(config.features.assistant
              ? [['/admin/catalog-assistant', 'Assistant catalogue']]
              : []),
            ['/admin/settings/storefront', 'Configuration de la boutique'],
          ].map(([href, label]) => (
            <Link key={href} href={href} className="panel spread">
              {label}
              <ChevronRight size={18} />
            </Link>
          ))}
        </div>
      </div>
    );
  const pageKey = product ? 'produit' : path;
  const pageLink = config.pageLinks[pageKey];
  return (
    <>
      {page}
      {pageLink && (
        <div className="wrap page-custom-link">
          <Link className="button outline" href={pageLink.href} aria-label={pageLink.ariaLabel}>
            {pageLink.label} <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>
      )}
    </>
  );
}
