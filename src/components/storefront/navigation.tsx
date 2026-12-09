'use client';

import { createContext, useContext } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

/**
 * Navigation de la boutique. Dans l'aperçu de l'administration, la boutique
 * est dessinée dans une iframe sans changer l'adresse de l'administration :
 * l'aperçu fournit alors sa propre navigation (page et filtres) via ce contexte.
 */
export type ShopNavigation = {
  /** Filtres de l'adresse courante (?collection=…). */
  search: URLSearchParams;
  push: (href: string) => void;
  /** Remplace l'adresse (filtres du catalogue) sans ajouter d'étape à l'historique. */
  replace: (href: string) => void;
  prefetch: (href: string) => void;
  /** Vrai dans l'aperçu de l'administration. */
  preview: boolean;
};

export const NavigationContext = createContext<ShopNavigation | null>(null);

export function useNavigation(): ShopNavigation {
  const provided = useContext(NavigationContext);
  const router = useRouter();
  const search = useSearchParams();
  if (provided) return provided;
  return {
    search: new URLSearchParams(search),
    push: (href) => router.push(href),
    replace: (href) => window.history.replaceState(null, '', href),
    prefetch: (href) => router.prefetch(href),
    preview: false,
  };
}

/** Découpe un lien interne en page et filtres ; null pour un lien externe ou d'administration. */
export function parseShopLink(href: string): { path: string; search: string } | null {
  let url: URL;
  try {
    url = new URL(href, 'https://boutique.local');
  } catch {
    return null;
  }
  if (url.origin !== 'https://boutique.local') return null;
  const path = url.pathname.replace(/^\/+|\/+$/g, '');
  if (path === 'admin' || path.startsWith('admin/') || path === 'pin') return null;
  return { path, search: url.search };
}
