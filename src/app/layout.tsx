import type { Metadata } from 'next';
import { defaultConfig } from '@/commerce/config';
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource-variable/inter';
import './styles.css';
import './storefront-editorial.css';
import './product-page.css';
import './mega-menu.css';
import './header-states.css';
import './footer.css';
import './info-pages.css';
import './catalog-filters.css';
import './account.css';
import './mobile-menu.css';
import './search.css';
import './cursors.css';
import './underline.css';
import './hover-theme.css';
import './checkout.css';
import './hero-transition.css';
import './reviews.css';
import './product-picker.css';
import './admin.css';

export const metadata: Metadata = {
  title: defaultConfig.name + ' — Maillots de football',
  description:
    'Maquette de la boutique de football ' + defaultConfig.name + '.',
  robots: { index: false, follow: false },
  icons: { icon: defaultConfig.favicon },
};

export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
