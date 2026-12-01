'use client';

import { useEffect, type CSSProperties } from 'react';
import Image from 'next/image';
import { useShop } from '@/commerce/store';
import type { Product } from '@/commerce/data';
import type { StoreConfig } from '@/commerce/config';

export function useLocalShop() {
  useEffect(() => {
    if (!useShop.persist.hasHydrated()) void useShop.persist.rehydrate();
  }, []);
}

export function theme(config: StoreConfig) {
  return {
    '--ink': config.primary,
    '--accent': config.accent,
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
    <div
      className="placeholder-shirt"
      role="img"
      aria-label="Illustration temporaire de maillot"
      style={
        {
          '--shirt': product.colors[0],
          '--stripe': product.colors[1],
        } as CSSProperties
      }
    >
      <span />
    </div>
  );
}
