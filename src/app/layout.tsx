import type { Metadata } from 'next';
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource-variable/inter';
import './styles.css';

export const metadata: Metadata = {
  title: 'JLSHOP — Maillots de football',
  description: 'Maquette de la boutique de football JLSHOP.',
  robots: { index: false, follow: false },
  icons: { icon: '/images/logo.jpeg' },
};

export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
