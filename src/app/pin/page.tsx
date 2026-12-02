import type { Metadata } from 'next';
import { PinForm } from '@/components/pin-form';
import { gateConfig, safeNext } from '@/lib/pin';

export const metadata: Metadata = {
  title: 'Accès protégé — JLSHOP',
  robots: { index: false, follow: false },
};

// Lu à chaque requête : la configuration vient de l'environnement du serveur.
export const dynamic = 'force-dynamic';

export default async function PinPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const params = await searchParams;
  const next = Array.isArray(params.next) ? params.next[0] : params.next;
  const config = gateConfig();
  return (
    <PinForm
      next={safeNext(next)}
      minutes={config.ok ? config.minutes : 60}
      configured={config.ok}
    />
  );
}
