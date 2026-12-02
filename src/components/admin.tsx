'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  Boxes,
  ClipboardList,
  Home as HomeIcon,
  Images,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Settings,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useShop } from '@/commerce/store';
import { defaultConfig } from '@/commerce/config';
import { accessibleLabel } from '@/commerce/accessibility';
import { Logo, useLocalShop } from './shared';
import { Dashboard } from './admin/dashboard';
import { Orders } from './admin/orders';
import { Suppliers } from './admin/suppliers';
import { Products } from './admin/products';
import { Shipping } from './admin/shipping';
import { CatalogAssistant } from './admin/catalog-assistant';
import { SettingsPage } from './admin/settings';
import { Messages } from './admin/messages';

const links = [
  ['/admin', 'Tableau de bord', LayoutDashboard, 'adminDashboard'],
  ['/admin/commandes', 'Commandes', ClipboardList, 'adminOrders'],
  ['/admin/produits', 'Produits', Boxes, 'adminProducts'],
  ['/admin/fournisseurs', 'Fournisseurs', Users, 'adminSuppliers'],
  ['/admin/expeditions', 'Expéditions', Truck, 'adminShipping'],
  ['/admin/messages', 'Messages', MessageSquare, 'adminMessages'],
  ['/admin/catalog-assistant', 'Assistant catalogue', Images, 'adminAssistant'],
  ['/admin/settings/storefront', 'Configuration boutique', Settings, 'adminSettings'],
  ['/', 'Voir la boutique', HomeIcon, 'adminStore'],
] as const;

export function Admin({ path }: { path: string }) {
  useLocalShop();
  const [menuOpen, setMenuOpen] = useState(false);
  const config = useShop((state) => state.config);
  const unreadMessages = useShop((state) =>
    state.chats.reduce((sum, thread) => sum + thread.unreadAdmin, 0),
  );
  const pages: Record<string, ReactNode> = {
    admin: <Dashboard />,
    'admin/commandes': <Orders config={config} />,
    'admin/produits': <Products config={config} />,
    'admin/fournisseurs': <Suppliers config={config} />,
    'admin/expeditions': <Shipping config={config} />,
    'admin/messages': <Messages config={config} />,
    'admin/catalog-assistant': <CatalogAssistant config={config} />,
    'admin/settings/storefront': <SettingsPage config={config} />,
  };
  return (
    <div className="admin">
      <aside className="admin-sidebar" onKeyDown={(event) => {
        if (event.key === 'Escape' && menuOpen) {
          setMenuOpen(false);
          event.currentTarget.querySelector<HTMLButtonElement>('.admin-menu-toggle')?.focus();
        }
      }}>
        <div className="admin-brand">
          <Logo config={defaultConfig} />
          <span className="admin-badge">Admin</span>
          <button
            type="button"
            className="admin-menu-toggle"
            aria-label={accessibleLabel(config, menuOpen ? 'adminMenuClose' : 'adminMenuOpen')}
            aria-controls="admin-navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            <span>Menu</span>
          </button>
        </div>
        <nav id="admin-navigation" aria-label={accessibleLabel(config, 'adminNavigation')} data-open={menuOpen}>
          {links
            .filter(
              ([href]) =>
                (href !== '/admin/fournisseurs' || config.features.suppliers) &&
                (href !== '/admin/expeditions' || config.features.tracking) &&
                (href !== '/admin/catalog-assistant' ||
                  config.features.assistant),
            )
            .map(([href, label, Icon, ariaKey]) => (
              <Link
                key={href}
                href={href}
                aria-label={accessibleLabel(config, ariaKey)}
                aria-current={href === '/' + path ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={17} />
                {label}
                {href === '/admin/messages' && unreadMessages > 0 && (
                  <span className="messages-count">
                    {unreadMessages}
                    <span className="visually-hidden"> non lu(s)</span>
                  </span>
                )}
              </Link>
            ))}
        </nav>
      </aside>
      <main className="admin-main" data-admin-page={path}>{pages[path]}</main>
    </div>
  );
}
