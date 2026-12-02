import { NextResponse } from 'next/server';
import {
  GATE_COOKIE,
  GATE_EXPIRY_COOKIE,
  PIN_LENGTH,
  gateConfig,
  samePin,
  signToken,
} from '@/lib/pin';

/**
 * Anti force brute : au-delà de 5 erreurs, l'adresse est bloquée 30 s, puis le
 * délai double (15 min au maximum). Le compteur est en mémoire : il repart à
 * zéro si le serveur redémarre, et chaque instance a le sien.
 */
const attempts = new Map<string, { failures: number; blockedUntil: number; last: number }>();
const FREE_ATTEMPTS = 5;
const MAX_BLOCK = 15 * 60_000;

function clientKey(request: Request) {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'local'
  );
}

function cookieOptions(maxAge: number, httpOnly: boolean) {
  return {
    httpOnly,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  };
}

export async function POST(request: Request) {
  const config = gateConfig();
  if (!config.ok)
    return NextResponse.json(
      { error: 'not-configured', message: config.reason },
      { status: 503 },
    );

  const key = clientKey(request);
  const state = attempts.get(key);
  const now = Date.now();
  if (state && state.blockedUntil > now) {
    const retryAfter = Math.ceil((state.blockedUntil - now) / 1000);
    return NextResponse.json(
      { error: 'locked', retryAfter },
      { status: 429, headers: { 'Retry-After': String(retryAfter) } },
    );
  }

  let pin = '';
  try {
    const body = (await request.json()) as { pin?: unknown };
    if (typeof body.pin === 'string') pin = body.pin;
  } catch {
    /* corps invalide : traité comme un code erroné */
  }

  const valid =
    new RegExp('^\\d{' + PIN_LENGTH + '}$').test(pin) && samePin(pin, config.pin);
  if (!valid) {
    const failures = (state && now - state.last < MAX_BLOCK ? state.failures : 0) + 1;
    const over = failures - FREE_ATTEMPTS;
    const blockedUntil =
      over >= 0 ? now + Math.min(30_000 * 2 ** over, MAX_BLOCK) : 0;
    attempts.set(key, { failures, blockedUntil, last: now });
    return NextResponse.json(
      {
        error: 'invalid',
        attemptsLeft: Math.max(0, FREE_ATTEMPTS - failures),
        retryAfter: blockedUntil ? Math.ceil((blockedUntil - now) / 1000) : 0,
      },
      { status: 401 },
    );
  }

  attempts.delete(key);
  const expiresAt = now + config.minutes * 60_000;
  const seconds = config.minutes * 60;
  const response = NextResponse.json({ ok: true, expiresAt });
  response.cookies.set(
    GATE_COOKIE,
    signToken(expiresAt, config.secret),
    cookieOptions(seconds, true),
  );
  response.cookies.set(
    GATE_EXPIRY_COOKIE,
    String(expiresAt),
    cookieOptions(seconds, false),
  );
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

/** Verrouille tout de suite : supprime les cookies d'accès. */
export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(GATE_COOKIE, '', cookieOptions(0, true));
  response.cookies.set(GATE_EXPIRY_COOKIE, '', cookieOptions(0, false));
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
