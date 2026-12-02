import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Verrou d'accès à la maquette : un code PIN à 10 chiffres, lu uniquement dans
 * l'environnement (`SITE_PIN`). Après un code correct, un cookie signé donne
 * accès pendant `SITE_PIN_MINUTES` minutes (60 par défaut), puis le site se
 * reverrouille. Tout le contrôle se fait côté serveur (voir `src/proxy.ts`).
 */

export const GATE_COOKIE = 'jl_gate';
/** Date d'expiration en clair, lue par le navigateur pour reverrouiller à l'heure. */
export const GATE_EXPIRY_COOKIE = 'jl_gate_exp';
export const PIN_LENGTH = 10;

export type GateConfig =
  | { ok: true; pin: string; minutes: number; secret: string }
  | { ok: false; reason: string };

export function gateConfig(): GateConfig {
  const pin = (process.env.SITE_PIN ?? '').trim();
  if (!new RegExp('^\\d{' + PIN_LENGTH + '}$').test(pin))
    return {
      ok: false,
      reason:
        'SITE_PIN doit contenir exactement ' + PIN_LENGTH + ' chiffres.',
    };
  const requested = Number.parseInt(process.env.SITE_PIN_MINUTES ?? '', 10);
  const minutes =
    Number.isFinite(requested) && requested > 0
      ? Math.min(requested, 24 * 60)
      : 60;
  // Le secret de signature dépend du PIN : le changer invalide les sessions.
  const secret = pin + '|' + (process.env.SITE_PIN_SECRET ?? '');
  return { ok: true, pin, minutes, secret };
}

/** Uniquement pour les tests automatiques en développement, jamais en production. */
export function gateBypassed() {
  return (
    process.env.NODE_ENV !== 'production' &&
    process.env.SITE_PIN_DISABLED === '1'
  );
}

const sign = (payload: string, secret: string) =>
  createHmac('sha256', secret).update(payload).digest('base64url');

export function signToken(expiresAt: number, secret: string) {
  const payload = String(expiresAt);
  return payload + '.' + sign(payload, secret);
}

export function verifyToken(token: string | undefined, secret: string) {
  if (!token) return false;
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra !== undefined) return false;
  const expected = sign(payload, secret);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  const expiresAt = Number(payload);
  return Number.isFinite(expiresAt) && expiresAt > Date.now();
}

/** Comparaison à temps constant, sans fuite sur la longueur ni les chiffres. */
export function samePin(candidate: string, expected: string) {
  const digest = (value: string) =>
    createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(candidate), digest(expected));
}

/** Redirection après saisie : uniquement un chemin interne. */
export function safeNext(value: string | undefined | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/';
  if (value.startsWith('/pin') || value.startsWith('/api/pin')) return '/';
  return value;
}
