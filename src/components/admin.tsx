'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  Boxes,
  ClipboardList,
  Home as HomeIcon,
  Images,
  KeyRound,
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
import { adminModules } from '@/commerce/cms-manifest';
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
import { Stats } from './admin/stats';
import { CmsAccess, CmsLocked } from './admin/cms-access';
import { LockButton } from '../components/lock-button';

const links = [
  ['/admin', 'Tableau de bord', LayoutDashboard, 'adminDashboard'],
  ['/admin/commandes', 'Commandes', ClipboardList, 'adminOrders'],
  ['/admin/produits', 'Produits', Boxes, 'adminProducts'],
  ['/admin/fournisseurs', 'Fournisseurs', Users, 'adminSuppliers'],
  ['/admin/expeditions', 'Expéditions', Truck, 'adminShipping'],
  ['/admin/stats', 'Statistiques', BarChart3, 'adminStats'],
  ['/admin/messages', 'Messages', MessageSquare, 'adminMessages'],
  ['/admin/catalog-assistant', 'Assistant catalogue', Images, 'adminAssistant'],
  ['/admin/settings/storefront', 'Configuration boutique', Settings, 'adminSettings'],
  ['/admin/acces-cms', 'Accès CMS', KeyRound, 'adminCms'],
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
    'admin/stats': <Stats />,
    'admin/messages': <Messages config={config} />,
    'admin/catalog-assistant': <CatalogAssistant config={config} />,
    'admin/settings/storefront': <SettingsPage config={config} />,
    'admin/acces-cms': <CmsAccess config={config} />,
  };
  // L'agence peut couper le CMS : seule la page d'accès reste ouverte.
  const locked = !config.cms.clientAccess && path !== 'admin/acces-cms';
  const modules = adminModules(config);
  const excluded = modules.some((module) => module.path === path && !module.enabled);
  const included = (href: string) => !modules.some((module) => '/' + module.path === href && !module.enabled);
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
            .filter(([href]) => included(href))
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
      <main className="admin-main" data-admin-page={path}>
        <div className="admin-page">{locked ? <CmsLocked /> : excluded ? (
          <section className="panel stack">
            <h1>Page non incluse dans le CMS</h1>
            <p>Cette page a été désactivée dans les accès du client.</p>
            <Link href="/admin/acces-cms" className="button outline">Gérer les pages du CMS</Link>
          </section>
        ) : pages[path]}</div>
        <footer className="admin-footer">
          <span className="admin-credit">
            <i aria-hidden="true" />
            <span>
              <strong>{config.name}</strong> · administration de démonstration
              · données locales, aucun envoi réel
            </span>
          </span>
          <nav aria-label="Liens utiles">
            <Link href="/">Voir la boutique</Link>
            {included('/admin/messages') && <Link href="/admin/messages">Messages</Link>}
            {included('/admin/stats') && <Link href="/admin/stats">Statistiques</Link>}
            {included('/admin/settings/storefront') && <Link href="/admin/settings/storefront">Configuration</Link>}
            <LockButton />
          </nav>
          <span>
            Réalisé par <strong>Franklin V.</strong>
          </span>
        </footer>
      </main>
    </div>
  );
}
