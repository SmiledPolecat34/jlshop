'use client';

import { type ReactNode } from 'react';
import Link from 'next/link';
import {
  Boxes,
  ClipboardList,
  Home as HomeIcon,
  Images,
  LayoutDashboard,
  Settings,
  Truck,
  Users,
} from 'lucide-react';
import { useShop } from '@/commerce/store';
import { defaultConfig } from '@/commerce/config';
import { Logo, useLocalShop } from './shared';
import { Dashboard } from './admin/dashboard';
import { Orders } from './admin/orders';
import { Suppliers } from './admin/suppliers';
import { Products } from './admin/products';
import { Shipping } from './admin/shipping';
import { CatalogAssistant } from './admin/catalog-assistant';
import { SettingsPage } from './admin/settings';

const links = [
  ['/admin', 'Tableau de bord', LayoutDashboard],
  ['/admin/commandes', 'Commandes', ClipboardList],
  ['/admin/produits', 'Produits', Boxes],
  ['/admin/fournisseurs', 'Fournisseurs', Users],
  ['/admin/expeditions', 'Expéditions', Truck],
  ['/admin/catalog-assistant', 'Assistant catalogue', Images],
  ['/admin/settings/storefront', 'Configuration boutique', Settings],
  ['/', 'Voir la boutique', HomeIcon],
] as const;

export function Admin({ path }: { path: string }) {
  useLocalShop();
  const config = useShop((state) => state.config);
  const pages: Record<string, ReactNode> = {
    admin: <Dashboard />,
    'admin/commandes': <Orders config={config} />,
    'admin/produits': <Products config={config} />,
    'admin/fournisseurs': <Suppliers config={config} />,
    'admin/expeditions': <Shipping config={config} />,
    'admin/catalog-assistant': <CatalogAssistant config={config} />,
    'admin/settings/storefront': <SettingsPage config={config} />,
  };
  return (
    <div className="admin">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <Logo config={defaultConfig} />
          <span className="admin-badge">Admin</span>
        </div>
        <nav aria-label="Administration">
          {links
            .filter(
              ([href]) =>
                (href !== '/admin/fournisseurs' || config.features.suppliers) &&
                (href !== '/admin/expeditions' || config.features.tracking) &&
                (href !== '/admin/catalog-assistant' ||
                  config.features.assistant),
            )
            .map(([href, label, Icon]) => (
              <Link
                key={href}
                href={href}
                aria-current={href === '/' + path ? 'page' : undefined}
              >
                <Icon size={17} />
                {label}
              </Link>
            ))}
        </nav>
      </aside>
      <main className="admin-main" data-admin-page={path}>{pages[path]}</main>
    </div>
  );
}
