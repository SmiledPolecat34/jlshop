'use client';

import { useEffect } from 'react';

/**
 * Reverrouille la page ouverte à l'heure exacte où l'accès expire, sans
 * attendre une prochaine navigation. L'heure vient d'un cookie lisible
 * (`jl_gate_exp`) ; la vraie vérification reste faite par le serveur.
 */
export function GateTimer() {
  useEffect(() => {
    const match = document.cookie.match(/(?:^|; )jl_gate_exp=(\d+)/);
    if (!match) return;
    // Navigation complète voulue : le serveur doit revérifier le cookie.
    const lock = () =>
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(
        '/pin?next=' +
          encodeURIComponent(window.location.pathname + window.location.search),
      );
    const left = Number(match[1]) - Date.now();
    if (left <= 0) {
      lock();
      return;
    }
    // setTimeout plafonne à ~24 jours ; la durée maximale ici est de 24 h.
    const timer = window.setTimeout(lock, left);
    return () => window.clearTimeout(timer);
  }, []);
  return null;
}
