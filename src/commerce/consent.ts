import { useSyncExternalStore } from 'react';

/**
 * Consentement aux cookies et traceurs. Le choix est gardé dans le navigateur
 * (stockage local) et dans un cookie `jl_consent` lisible par le serveur ou un
 * outil marketing. Tant que le visiteur n'a pas choisi, seuls les traceurs
 * strictement nécessaires sont actifs : rien n'est mesuré.
 */

export const CONSENT_KEY = 'jlshop-consent-v1';
export const CONSENT_COOKIE = 'jl_consent';
export const MARKETING_KEY = 'jlshop-marketing-events-v1';
/** Le choix est redemandé au bout de 6 mois. */
const COOKIE_DAYS = 182;
const MAX_EVENTS = 100;

export type Consent = {
  /** Toujours vrai : panier, session et accès ne peuvent pas être refusés. */
  necessary: true;
  /** Mesure d'audience (pages vues, parcours). */
  analytics: boolean;
  /** Données marketing (produits consultés, ciblage, relances). */
  marketing: boolean;
  decidedAt: string;
};

export type MarketingEvent = {
  at: string;
  type: 'page' | 'product' | 'cart';
  label: string;
};

const changed = 'jlshop-consent-change';
const choose = new EventTarget();

function parse(raw: string | null): Consent | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<Consent>;
    if (typeof value.decidedAt !== 'string') return null;
    const age = Date.now() - Date.parse(value.decidedAt);
    if (!Number.isFinite(age) || age > COOKIE_DAYS * 86_400_000) return null;
    return {
      necessary: true,
      analytics: value.analytics === true,
      marketing: value.marketing === true,
      decidedAt: value.decidedAt,
    };
  } catch {
    return null;
  }
}

let cacheRaw: string | null | undefined;
let cacheValue: Consent | null = null;

function snapshot(): Consent | null {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(CONSENT_KEY);
  } catch {
    /* Stockage bloqué : le choix reste « non décidé ». */
  }
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    cacheValue = parse(raw);
  }
  return cacheValue;
}

function subscribe(listener: () => void) {
  choose.addEventListener(changed, listener);
  window.addEventListener('storage', listener);
  return () => {
    choose.removeEventListener(changed, listener);
    window.removeEventListener('storage', listener);
  };
}

/** `undefined` côté serveur, `null` tant que le visiteur n'a pas choisi. */
export function useConsent() {
  return useSyncExternalStore(subscribe, snapshot, () => undefined);
}

export function saveConsent(choice: { analytics: boolean; marketing: boolean }) {
  const value: Consent = { necessary: true, ...choice, decidedAt: new Date().toISOString() };
  const serialized = JSON.stringify(value);
  try {
    window.localStorage.setItem(CONSENT_KEY, serialized);
    // Retirer son accord efface aussi les données déjà collectées.
    if (!choice.marketing && !choice.analytics) window.localStorage.removeItem(MARKETING_KEY);
  } catch {
    /* Ignoré : le cookie ci-dessous garde le choix pour le serveur. */
  }
  document.cookie =
    CONSENT_COOKIE +
    '=' +
    encodeURIComponent(
      JSON.stringify({ a: choice.analytics ? 1 : 0, m: choice.marketing ? 1 : 0 }),
    ) +
    '; Path=/; Max-Age=' +
    COOKIE_DAYS * 86_400 +
    '; SameSite=Lax' +
    (window.location.protocol === 'https:' ? '; Secure' : '');
  choose.dispatchEvent(new Event(changed));
}

/** Efface le choix : le bandeau réapparaît. */
export function resetConsent() {
  try {
    window.localStorage.removeItem(CONSENT_KEY);
    window.localStorage.removeItem(MARKETING_KEY);
  } catch {
    /* Rien à effacer. */
  }
  document.cookie = CONSENT_COOKIE + '=; Path=/; Max-Age=0; SameSite=Lax';
  choose.dispatchEvent(new Event(changed));
}

/**
 * Enregistre un événement marketing localement, uniquement si le visiteur y a
 * consenti. Simulation : rien n'est envoyé à un service externe.
 */
export function trackMarketing(type: MarketingEvent['type'], label: string) {
  const consent = snapshot();
  if (!consent || !(consent.marketing || (consent.analytics && type === 'page'))) return;
  try {
    const events = readMarketingEvents();
    events.push({ at: new Date().toISOString(), type, label });
    window.localStorage.setItem(MARKETING_KEY, JSON.stringify(events.slice(-MAX_EVENTS)));
  } catch {
    /* Quota ou stockage bloqué : l'événement est simplement perdu. */
  }
}

export function readMarketingEvents(): MarketingEvent[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(MARKETING_KEY) ?? '[]');
    return Array.isArray(value) ? (value as MarketingEvent[]) : [];
  } catch {
    return [];
  }
}
