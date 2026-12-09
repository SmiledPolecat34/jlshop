import type { StoreConfig } from './config';

/** Choix du visiteur, conservé sur son appareil (pas dans la config boutique). */
export const schemeStorageKey = 'jlshop-theme';
export const schemeEvent = 'jlshop-theme-change';

export type Scheme = 'light' | 'dark';

export function readChoice(): Scheme | null {
  try {
    const value = window.localStorage.getItem(schemeStorageKey);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

export function saveChoice(scheme: Scheme) {
  try {
    window.localStorage.setItem(schemeStorageKey, scheme);
  } catch {
    /* Stockage indisponible : le choix vaut pour la page en cours. */
  }
  window.dispatchEvent(new Event(schemeEvent));
}

/** Thème appliqué : choix du visiteur, sinon réglage de la boutique. */
export function resolveScheme(
  config: Pick<StoreConfig, 'darkModeEnabled' | 'darkModeDefault'>,
  choice: Scheme | null,
  systemDark: boolean,
): Scheme {
  if (!config.darkModeEnabled) return 'light';
  if (choice) return choice;
  if (config.darkModeDefault === 'system') return systemDark ? 'dark' : 'light';
  return config.darkModeDefault;
}
