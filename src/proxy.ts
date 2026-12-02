import { NextResponse, type NextRequest } from 'next/server';
import { GATE_COOKIE, gateBypassed, gateConfig, verifyToken } from '@/lib/pin';

/**
 * Verrou de la maquette : sans cookie d'accès valide, toute page est remplacée
 * par l'écran de saisie du code PIN. Seuls la page /pin, son API et le logo
 * affiché sur cet écran restent ouverts.
 */
const OPEN_PATHS = new Set(['/pin', '/api/pin', '/images/logo.jpeg', '/favicon.ico']);

function locked(status: number, body: string, type: string) {
  return new NextResponse(body, {
    status,
    headers: {
      'Content-Type': type,
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

export function proxy(request: NextRequest) {
  if (gateBypassed()) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const config = gateConfig();

  // Sans PIN valide dans l'environnement, rien ne s'ouvre (le verrou échoue fermé).
  if (!config.ok)
    return locked(
      503,
      '<!doctype html><meta charset="utf-8"><title>Accès verrouillé</title>' +
        '<body style="font:16px system-ui;display:grid;place-items:center;min-height:100vh;margin:0">' +
        '<p>Accès verrouillé : le code d’accès n’est pas configuré sur ce serveur.</p>',
      'text/html; charset=utf-8',
    );

  const open = OPEN_PATHS.has(pathname);
  const allowed = verifyToken(
    request.cookies.get(GATE_COOKIE)?.value,
    config.secret,
  );

  if (allowed || open) {
    const response = NextResponse.next();
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    // Pages protégées : jamais mises en cache par un intermédiaire.
    if (!open) response.headers.set('Cache-Control', 'private, no-store');
    return response;
  }

  if (
    (request.method !== 'GET' && request.method !== 'HEAD') ||
    pathname.startsWith('/api/')
  )
    return locked(
      401,
      JSON.stringify({ error: 'Code d’accès requis.' }),
      'application/json',
    );

  const target = request.nextUrl.clone();
  target.pathname = '/pin';
  target.search = '?next=' + encodeURIComponent(pathname + search);
  const response = NextResponse.redirect(target);
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

export const config = {
  // Les fichiers de build (/_next) ne contiennent aucun secret : ils restent
  // servis pour que l'écran de saisie puisse s'afficher.
  matcher: ['/((?!_next/).*)'],
};
