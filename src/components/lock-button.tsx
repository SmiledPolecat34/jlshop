'use client';

import { LockKeyhole } from 'lucide-react';

/** Reverrouille la maquette immédiatement (supprime le cookie d'accès). */
export function LockButton() {
  return (
    <button
      type="button"
      className="admin-lock"
      onClick={async () => {
        try {
          await fetch('/api/pin', { method: 'DELETE' });
        } finally {
          // Navigation complète : le serveur doit revérifier le cookie.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.assign('/pin');
        }
      }}
    >
      <LockKeyhole size={14} aria-hidden="true" /> Verrouiller
    </button>
  );
}
