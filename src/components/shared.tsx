'use client';

import { useEffect, type CSSProperties } from 'react';
import Image from 'next/image';
import { ImageOff } from 'lucide-react';
import { useShop } from '@/commerce/store';
import type { Product } from '@/commerce/data';
import type { StoreConfig } from '@/commerce/config';
import { accentOnDark, readableText } from '@/commerce/contrast';
import { darkVars } from '@/commerce/dark-palette';

export function useLocalShop() {
  useEffect(() => {
    if (!useShop.persist.hasHydrated()) void useShop.persist.rehydrate();
    // Un autre onglet a écrit : on relit avant d'écrire, sinon un onglet resté
    // ouvert réenregistrerait ses anciennes couleurs par-dessus les nouvelles.
    const sync = (event: StorageEvent) => {
      if (event.key === 'jlshop-demo-v1') void useShop.persist.rehydrate();
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
}

export function theme(config: StoreConfig, dark = false) {
  // Couleurs de l'assistant : définies seulement si choisies dans le CMS.
  const assistant: Record<string, string> = {};
  if (config.assistantColor) {
    assistant['--assistant-color'] = config.assistantColor;
    assistant['--assistant-on-color'] = readableText(config.assistantColor);
  }
  if (config.assistantBubble) {
    assistant['--assistant-bubble'] = config.assistantBubble;
    assistant['--assistant-on-bubble'] = readableText(config.assistantBubble);
  }
  if (config.assistantBackground)
    assistant['--assistant-bg'] = config.assistantBackground;
  const base: Record<string, string> = {
    ...assistant,
    '--ink': config.primary,
    '--accent': config.accent,
    '--text': config.text,
    '--muted': config.muted,
    '--on-ink': config.onPrimary,
    '--on-accent': config.onAccent,
    // Dérivés recalculés ici : une variable qui en référence une autre se
    // résout là où elle est déclarée, pas là où le thème est appliqué.
    '--accent-on-dark': accentOnDark(config.accent, config.primary),
    '--accent-deep': `color-mix(in srgb, ${config.accent} 77%, black)`,
    '--accent-soft': `color-mix(in srgb, ${config.accent} 9%, white)`,
    '--accent-line': `color-mix(in srgb, ${config.accent} 28%, white)`,
    '--hover': `color-mix(in srgb, ${config.accent} 19%, white)`,
    '--display': `"${config.typography}", sans-serif`,
    '--radius': `${config.corners}px`,
  };
  // Copie des couleurs claires : les blocs remis à l'endroit en mode sombre
  // (hero, collections) les reprennent pour garder leur rendu d'origine.
  const light = Object.fromEntries(
    Object.entries(base)
      .filter(([key]) => !key.startsWith('--assistant') && key !== '--display' && key !== '--radius')
      .map(([key, value]) => ['--lt-' + key.slice(2), value]),
  );
  // Fonds du thème clair : posés seulement s'ils ont été changés.
  const paper =
    config.pageColor.toLowerCase() === '#ffffff'
      ? '#f5f6f9'
      : `color-mix(in srgb, ${config.pageColor} 96%, #101a32)`;
  const backgrounds: Record<string, string> = {};
  if (config.surfaceColor.toLowerCase() !== '#ffffff')
    backgrounds['--surface'] = config.surfaceColor;
  if (config.pageColor.toLowerCase() !== '#ffffff') backgrounds['--paper'] = paper;
  return {
    ...base,
    ...light,
    '--lt-surface': config.surfaceColor,
    '--lt-paper': paper,
    ...(dark ? darkVars(config) : backgrounds),
  } as CSSProperties;
}

/**
 * Logo de la boutique. Les deux versions (jour et nuit) sont dans la page, le
 * thème sombre choisit celle qui s'affiche. `scheme="dark"` impose la version
 * nuit sur un fond toujours sombre (menu de l'administration).
 */
export function Logo({
  config,
  scheme,
}: {
  config: StoreConfig;
  scheme?: 'dark';
}) {
  const night = config.logoDark || config.logo;
  return (
    <span className="brand">
      <span className={'brand-mark' + (scheme === 'dark' ? ' is-night' : '')}>
        {scheme !== 'dark' && (
          <Image
            src={config.logo}
            alt=""
            fill
            sizes="38px"
            loading="eager"
            unoptimized
            className="logo-light"
          />
        )}
        <Image
          src={night}
          alt=""
          fill
          sizes="38px"
          loading="eager"
          unoptimized
          className="logo-dark"
        />
      </span>
      <span className="brand-name">{config.name.replace(/^JL\s*/i, '') || config.name}</span>
    </span>
  );
}

/** Adresse d'une image redimensionnée par Next (largeur parmi celles de la config). */
export const resized = (src: string, width: number) =>
  src.startsWith('/') && !src.endsWith('.svg')
    ? '/_next/image?url=' + encodeURIComponent(src) + '&w=' + width + '&q=75'
    : src;

export function ProductImage({
  product,
  priority = false,
  sizes = '(max-width: 720px) 50vw, 25vw',
  original = false,
}: {
  product: Product;
  priority?: boolean;
  sizes?: string;
  /** Garde le fichier d'origine, par exemple pour le zoom de la fiche produit. */
  original?: boolean;
}) {
  return product.image ? (
    <Image
      className="product-photo"
      src={product.image}
      alt={product.name}
      fill
      sizes={sizes}
      unoptimized={original}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
    />
  ) : (
    <div className="unavailable-photo">
      <ImageOff size={28} aria-hidden="true" />
      <span>Photo indisponible</span>
    </div>
  );
}
