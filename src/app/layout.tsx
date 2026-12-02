import type { Metadata } from 'next';
import { defaultConfig } from '@/commerce/config';
import { GateTimer } from '@/components/gate-timer';
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource-variable/inter';
import '@fontsource-variable/dm-sans';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/700.css';
import '@fontsource/barlow/800.css';
import '@fontsource/archivo-black/400.css';
import '@fontsource/oswald/500.css';
import '@fontsource/oswald/700.css';
import '@fontsource/bebas-neue/400.css';
import '@fontsource/anton/400.css';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/800.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/playfair-display/600.css';
import '@fontsource/playfair-display/800.css';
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
import './contrast-report.css';
import './chat.css';
import './admin-extra.css';
import './spacing.css';
import './pin.css';
import './consent.css';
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
      <body>
        {children}
        <GateTimer />
      </body>
    </html>
  );
}
