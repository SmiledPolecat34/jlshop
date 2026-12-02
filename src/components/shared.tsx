'use client';

import { useEffect, type CSSProperties } from 'react';
import Image from 'next/image';
import { ImageOff } from 'lucide-react';
import { useShop } from '@/commerce/store';
import type { Product } from '@/commerce/data';
import type { StoreConfig } from '@/commerce/config';
import { accentOnDark } from '@/commerce/contrast';

export function useLocalShop() {
  useEffect(() => {
    if (!useShop.persist.hasHydrated()) void useShop.persist.rehydrate();
  }, []);
}

export function theme(config: StoreConfig) {
  return {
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
  } as CSSProperties;
}

export function Logo({ config }: { config: StoreConfig }) {
  return (
    <span className="brand">
      <span className="brand-mark">
        <Image
          src={config.logo}
          alt=""
          fill
          sizes="38px"
          loading="eager"
          unoptimized
          className={config.logo === '/images/logo.jpeg' ? 'jl-original' : ''}
        />
      </span>
      <span>{config.name}</span>
    </span>
  );
}

export function ProductImage({
  product,
  priority = false,
}: {
  product: Product;
  priority?: boolean;
}) {
  return product.image ? (
    <Image
      className="product-photo"
      src={product.image}
      alt={product.name}
      fill
      sizes="(max-width: 720px) 50vw, 36vw"
      unoptimized
      loading={priority ? 'eager' : 'lazy'}
    />
  ) : (
    <div className="unavailable-photo">
      <ImageOff size={28} aria-hidden="true" />
      <span>Photo indisponible</span>
    </div>
  );
}
