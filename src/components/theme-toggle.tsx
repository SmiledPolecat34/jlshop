'use client';

import {
  createContext,
  useContext,
  useEffect,
  useSyncExternalStore,
  type RefObject,
} from 'react';
import { Moon, Sun } from 'lucide-react';
import type { StoreConfig } from '@/commerce/config';
import { darkVars } from '@/commerce/dark-palette';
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

/** Pose le thème (sombre ou clair) sur le `<html>` d'un document. */
export function applyScheme(root: HTMLElement, config: StoreConfig, scheme: Scheme) {
  const page = scheme === 'dark' ? darkVars(config)['--dark-page'] : undefined;
  if (scheme === 'dark') root.setAttribute('data-theme', 'dark');
  else root.removeAttribute('data-theme');
  if (page) root.style.setProperty('--dark-page', page);
  else root.style.removeProperty('--dark-page');
  // Fond de page du thème clair, s'il a été changé.
  if (scheme === 'light' && config.pageColor.toLowerCase() !== '#ffffff')
    root.style.setProperty('--page', config.pageColor);
  else root.style.removeProperty('--page');
}

/**
 * Pose `data-theme` sur le document qui contient la boutique. L'aperçu de
 * l'administration passe par une iframe : on vise donc le document du nœud.
 */
export function useApplyScheme(
  config: StoreConfig,
  scope: RefObject<HTMLElement | null>,
  forced?: Scheme,
) {
  const visitor = useScheme(config);
  const scheme = forced ?? visitor;
  useEffect(() => {
    const root = scope.current?.ownerDocument.documentElement;
    if (!root) return;
    applyScheme(root, config, scheme);
    // En quittant la boutique, rien de son thème ne reste sur la page.
    return () => {
      applyScheme(root, config, 'light');
      root.style.removeProperty('--page');
    };
  }, [config, scheme, scope]);
}

/**
 * Dans le simulateur de l'administration, le bouton lune / soleil ne change que
 * l'aperçu : il ne touche ni au choix réel du visiteur ni au reste de l'admin.
 */
export const SchemeOverride = createContext<{
  scheme: Scheme;
  set: (scheme: Scheme) => void;
} | null>(null);

export function ThemeToggle({ config }: { config: StoreConfig }) {
  const override = useContext(SchemeOverride);
  const visitor = useScheme(config);
  if (!config.darkModeEnabled) return null;
  const scheme = override ? override.scheme : visitor;
  const dark = scheme === 'dark';
  return (
    <button
      className="icon theme-toggle"
      type="button"
      data-scheme={scheme}
      aria-label={dark ? 'Passer en mode clair' : 'Passer en mode sombre'}
      title={dark ? 'Mode clair' : 'Mode sombre'}
      onClick={() => {
        const next = dark ? 'light' : 'dark';
        if (override) override.set(next);
        else saveChoice(next);
      }}
    >
      <Sun className="theme-sun" aria-hidden="true" />
      <Moon className="theme-moon" aria-hidden="true" />
    </button>
  );
}
