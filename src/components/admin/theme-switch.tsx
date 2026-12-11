'use client';

/** Mode clair / sombre de l'administration, indépendant de celui des visiteurs. */
import { useEffect, useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';
import type { Scheme } from '@/commerce/color-scheme';

const storageKey = 'jlshop-admin-theme';
const event = 'jlshop-admin-theme-change';

const read = (): Scheme => {
  try {
    return localStorage.getItem(storageKey) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};
const subscribe = (notify: () => void) => {
  window.addEventListener(event, notify);
  window.addEventListener('storage', notify);
  return () => {
    window.removeEventListener(event, notify);
    window.removeEventListener('storage', notify);
  };
};

export function AdminThemeSwitch() {
  const scheme = useSyncExternalStore(subscribe, read, (): Scheme => 'light');
  useEffect(() => {
    const root = document.documentElement;
    if (scheme === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
    // En quittant l'administration, la boutique reprend son propre thème.
    return () => root.removeAttribute('data-theme');
  }, [scheme]);
  function choose(next: Scheme) {
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      /* Stockage indisponible : le thème reste clair. */
    }
    window.dispatchEvent(new Event(event));
  }
  return (
    <div className="admin-theme" role="group" aria-label="Apparence de l’administration">
      {(
        [
          ['light', 'Clair', Sun],
          ['dark', 'Sombre', Moon],
        ] as const
      ).map(([value, label, Icon]) => (
        <button
          key={value}
          type="button"
          aria-pressed={scheme === value}
          title={'Mode ' + label.toLowerCase()}
          onClick={() => choose(value)}
        >
          <Icon size={15} aria-hidden="true" />
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}
