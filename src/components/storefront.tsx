'use client';

import { useEffect, useMemo, useRef } from 'react';
import dynamic from 'next/dynamic';
import { catalog, useShop } from '@/commerce/store';
import { theme, useLocalShop } from './shared';
import { useApplyScheme, useScheme } from './theme-toggle';
import { attachDragScroll } from './drag-scroll';
import { Header, Footer } from './storefront/chrome';
import { StorePage } from './storefront/page';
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
  return (
    <div className="storefront" style={theme(config, dark)} ref={root}>
      <a className="skip" href="#main">
        Aller au contenu
      </a>
      <Header key={'header-' + path} config={config} path={path} items={items} />
      <main id="main" key={path}>
        <StorePage path={path} config={config} items={items} />
      </main>
      <Footer config={config} />
      {config.features.cookies && <CookieBanner />}
      {path !== 'chat' && config.assistantEnabled && (
        <Assistant config={config} items={items} />
      )}
    </div>
  );
}
