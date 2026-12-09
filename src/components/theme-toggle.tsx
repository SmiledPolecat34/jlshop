'use client';

import { useEffect, useSyncExternalStore, type RefObject } from 'react';
import { Moon, Sun } from 'lucide-react';
import type { StoreConfig } from '@/commerce/config';
import {
  readChoice,
  resolveScheme,
  saveChoice,
  schemeEvent,
  schemeStorageKey,
  type Scheme,
} from '@/commerce/color-scheme';

const query = '(prefers-color-scheme: dark)';

function subscribe(notify: () => void) {
  const media = window.matchMedia(query);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === schemeStorageKey) notify();
  };
  window.addEventListener(schemeEvent, notify);
  window.addEventListener('storage', onStorage);
  media.addEventListener('change', notify);
  return () => {
    window.removeEventListener(schemeEvent, notify);
    window.removeEventListener('storage', onStorage);
    media.removeEventListener('change', notify);
  };
}

/** Thème courant du visiteur ; « light » côté serveur pour éviter tout écart. */
export function useScheme(config: StoreConfig): Scheme {
  const choice = useSyncExternalStore(subscribe, readChoice, () => null);
  const systemDark = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
  return resolveScheme(config, choice, systemDark);
}

/**
 * Pose `data-theme` sur le document qui contient la boutique. L'aperçu de
 * l'administration passe par une iframe : on vise donc le document du nœud.
 */
export function useApplyScheme(
  config: StoreConfig,
  scope: RefObject<HTMLElement | null>,
) {
  const scheme = useScheme(config);
  useEffect(() => {
    const root = scope.current?.ownerDocument.documentElement;
    if (!root) return;
    if (scheme === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
    return () => root.removeAttribute('data-theme');
  }, [scheme, scope]);
}

export function ThemeToggle({ config }: { config: StoreConfig }) {
  const scheme = useScheme(config);
  if (!config.darkModeEnabled) return null;
  const dark = scheme === 'dark';
  return (
    <button
      className="icon theme-toggle"
      type="button"
      data-scheme={scheme}
      aria-label={dark ? 'Passer en mode clair' : 'Passer en mode sombre'}
      title={dark ? 'Mode clair' : 'Mode sombre'}
      onClick={() => saveChoice(dark ? 'light' : 'dark')}
    >
      <Sun className="theme-sun" aria-hidden="true" />
      <Moon className="theme-moon" aria-hidden="true" />
    </button>
  );
}
