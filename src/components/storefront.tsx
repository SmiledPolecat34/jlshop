'use client';

import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { ChevronRight, Heart } from 'lucide-react';
import { catalog, useShop } from '@/commerce/store';
import { theme, useLocalShop } from './shared';
import { useApplyScheme, useScheme } from './theme-toggle';
import { attachDragScroll } from './drag-scroll';
import { Header, Footer, Crumb } from './storefront/chrome';
import { Home } from './storefront/home';
import { ProductGrid, Catalog } from './storefront/catalog';
import { ProductPage } from './storefront/product';
import { Basket, Tracking } from './storefront/checkout';
import { PhotoCredits } from './storefront/photo-credits';
import { LegalNotice, SizeGuide } from './storefront/info-pages';
import { AccountPage } from './storefront/account';
import { DocPage, docSlugs } from './storefront/doc-pages';
import { ChatPage } from './storefront/chat';
import { CookieBanner } from './storefront/cookie-consent';

// L'assistant n'est pas visible au premier affichage : son code arrive après la page.
const Assistant = dynamic(
  () => import('./storefront/assistant').then((module) => module.Assistant),
  { ssr: false },
);
import { trackMarketing } from '@/commerce/consent';

export function Storefront({ path }: { path: string }) {
  useLocalShop();
  const root = useRef<HTMLDivElement>(null);
  const config = useShop((state) => state.config);
  useApplyScheme(config, root);
  const dark = useScheme(config) === 'dark';
  useEffect(() => {
    const doc = root.current?.ownerDocument;
    return doc ? attachDragScroll(doc) : undefined;
  }, []);
  const overrides = useShop((state) => state.overrides);
  const favorites = useShop((state) => state.favorites);
  const items = useMemo(() => catalog(overrides), [overrides]);
  const product = items.find((item) => path === 'produit/' + item.id);
  useEffect(() => {
    document
      .querySelector<HTMLLinkElement>('link[rel="icon"]')
      ?.setAttribute('href', config.favicon);
  }, [config.favicon]);
  useEffect(() => {
    // Sans consentement enregistré, cet appel ne fait rien.
    trackMarketing(product ? 'product' : 'page', product ? product.name : '/' + path);
  }, [path, product]);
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
    <div className="storefront" style={theme(config, dark)} ref={root}>
      <a className="skip" href="#main">
        Aller au contenu
      </a>
      <Header key={'header-' + path} config={config} path={path} items={items} />
      <main id="main" key={path}>
        {page}
        {pageLink && (
          <div className="wrap page-custom-link">
            <Link className="button outline" href={pageLink.href} aria-label={pageLink.ariaLabel}>
              {pageLink.label} <ChevronRight size={16} aria-hidden="true" />
            </Link>
          </div>
        )}
      </main>
      <Footer config={config} />
      {config.features.cookies && <CookieBanner />}
      {path !== 'chat' && config.assistantEnabled && (
        <Assistant config={config} items={items} />
      )}
    </div>
  );
}
