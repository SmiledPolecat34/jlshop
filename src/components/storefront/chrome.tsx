'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ThemeToggle } from '../theme-toggle';
import { useNavigation } from './navigation';
import {
  ArrowRight,
  ChevronRight,
  CircleHelp,
  Heart,
  Lock,
  Menu,
  MessageCircle,
  Package,
  RotateCcw,
  Search,
  ShoppingBag,
  Truck,
  UserRound,
  X,
} from 'lucide-react';
import { useShop } from '@/commerce/store';
import type { StoreConfig } from '@/commerce/config';
import { accessibleLabel } from '@/commerce/accessibility';
import { Logo } from '../shared';
import type { Product } from '@/commerce/data';
import { carriers } from '@/commerce/shipping';
import { buildMegaMenu, buildSubNav, megaKind } from '@/commerce/subnav';
import { CartOverlay, SearchOverlay } from './overlays';

const DESKTOP_HOVER = '(min-width: 1051px) and (hover: hover)';
const MENU_SELECTOR = '.mega-item, .header-popover';

function unpinMenus(root: ParentNode, except?: Element | null) {
  root.querySelectorAll<HTMLElement>('[data-pinned]').forEach((menu) => {
    if (menu === except) return;
    delete menu.dataset.pinned;
    if (menu instanceof HTMLDetailsElement) menu.open = false;
  });
}

/**
 * Sur ordinateur, le survol ouvre le menu ; un clic l'épingle (il reste ouvert
 * même quand la souris quitte la zone) et un second clic le referme tout de
 * suite. Le clavier (Entrée) garde son comportement normal.
 */
function togglePinnedMenu(event: MouseEvent<HTMLElement>) {
  if (
    event.detail === 0 ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    !window.matchMedia(DESKTOP_HOVER).matches
  )
    return;
  const menu = event.currentTarget.closest<HTMLElement>(MENU_SELECTOR);
  if (!menu) return;
  event.preventDefault();
  if (menu.dataset.pinned) {
    delete menu.dataset.pinned;
    // Masque le panneau jusqu'à ce que la souris quitte le bouton.
    menu.dataset.dismissed = '1';
    if (menu instanceof HTMLDetailsElement) menu.open = false;
    if (menu.contains(document.activeElement))
      (document.activeElement as HTMLElement).blur();
    return;
  }
  unpinMenus(menu.ownerDocument, menu);
  delete menu.dataset.dismissed;
  menu.dataset.pinned = '1';
  if (menu instanceof HTMLDetailsElement) menu.open = true;
}

function leaveMenu(menu: HTMLElement) {
  delete menu.dataset.dismissed;
}

function hoverHeaderMenu(
  event: PointerEvent<HTMLDetailsElement>,
  open: boolean,
) {
  if (
    event.pointerType !== 'mouse' ||
    !window.matchMedia(DESKTOP_HOVER).matches
  )
    return;
  const menu = event.currentTarget;
  if (open) {
    if (!menu.dataset.dismissed) menu.open = true;
    return;
  }
  leaveMenu(menu);
  if (menu.dataset.pinned) return;
  menu.open = false;
  // Après un clic, le focus resterait dans le menu et le garderait ouvert.
  if (menu.contains(document.activeElement))
    (document.activeElement as HTMLElement).blur();
}

function MegaAvatar({ product }: { product: Product }) {
  return (
    <span className="mega-avatar" aria-hidden="true">
      {product.image ? (
        <Image
          src={product.image}
          alt=""
          fill
          sizes="40px"
          unoptimized
          loading="lazy"
        />
      ) : (
        product.team.slice(0, 2).toUpperCase()
      )}
    </span>
  );
}

function MobileMenu({
  config,
  items,
  close,
  openCart,
}: {
  config: StoreConfig;
  items: Product[];
  close: () => void;
  openCart: () => void;
}) {
  const favorites = useShop((state) => state.favorites.length);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);
  const faqAvailable = config.sections.some(
    (section) => section.type === 'faq' && section.enabled,
  );
  const featured = config.navigation.flatMap((item) => {
    const kind = megaKind(item.href);
    return kind === 'Clubs' || kind === 'Nations' ? [{ item, kind }] : [];
  });
  const others = config.navigation.filter((item) => {
    const kind = megaKind(item.href);
    return kind !== 'Clubs' && kind !== 'Nations';
  });
  const faces = (kind: string) => {
    const wanted =
      kind === 'Clubs'
        ? items.filter((entry) => entry.collection === 'Clubs')
        : items.filter((entry) => entry.league === 'Sélections');
    const seen = new Set<string>();
    return wanted
      .filter((entry) => !seen.has(entry.team) && !!seen.add(entry.team))
      .slice(0, 3);
  };
  return (
    <>
      <div className="mobile-backdrop" onClick={close} />
      <nav
        className="mobile-panel"
        id="mobile-menu"
        aria-label={accessibleLabel(config, 'mainNavigation')}
      >
        <div className="mobile-panel-top">
          <button
            type="button"
            className="mobile-panel-close"
            aria-label={accessibleLabel(config, 'menuClose')}
            autoFocus
            onClick={close}
          >
            <X size={22} />
          </button>
          {config.features.search && (
            <form
              className="mobile-panel-search"
              action="/catalogue"
              role="search"
            >
              <Search size={18} aria-hidden="true" />
              <input
                name="q"
                type="search"
                placeholder="Rechercher un club…"
                aria-label={accessibleLabel(config, 'mobileSearch')}
              />
            </form>
          )}
        </div>
        <div className="mobile-panel-body">
          {featured.map(({ item, kind }) => (
            <Link
              key={item.href}
              className="mobile-feature"
              href={item.href}
              aria-label={item.ariaLabel}
              onClick={close}
            >
              <b>{item.label}</b>
              <span className="mobile-faces" aria-hidden="true">
                {faces(kind).map((entry) => (
                  <MegaAvatar key={entry.id} product={entry} />
                ))}
              </span>
              <span className="mobile-go" aria-hidden="true">
                <ArrowRight size={16} />
              </span>
            </Link>
          ))}
          <div className="mobile-tiles">
            {others.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.ariaLabel}
                onClick={close}
              >
                <b>{item.label}</b>
                <span className="mobile-go" aria-hidden="true">
                  <ArrowRight size={15} />
                </span>
              </Link>
            ))}
            {config.features.favorites && (
              <Link href="/favoris" onClick={close}>
                <b>Mes favoris{favorites > 0 ? ' (' + favorites + ')' : ''}</b>
                <span className="mobile-go" aria-hidden="true">
                  <Heart size={15} />
                </span>
              </Link>
            )}
          </div>
          {config.features.promotions && config.promotion && (
            <p className="mobile-promo">
              <Truck size={20} aria-hidden="true" />
              <b>{config.promotion}</b>
            </p>
          )}
        </div>
        <div className="mobile-panel-bar">
          <Link href="/compte" onClick={close}>
            <UserRound size={18} aria-hidden="true" /> Compte
          </Link>
          <Link
            href={faqAvailable ? '/#questions' : '/guide-des-tailles'}
            onClick={close}
          >
            <CircleHelp size={18} aria-hidden="true" /> Aide
          </Link>
          <button type="button" className="dark" onClick={openCart}>
            <ShoppingBag size={18} aria-hidden="true" /> Panier
          </button>
        </div>
      </nav>
    </>
  );
}

/** Incrémenté à chaque hausse de `value`, pour rejouer une animation. */
function useBump(value: number) {
  const [shown, setShown] = useState(value);
  const [bump, setBump] = useState(0);
  if (shown !== value) {
    setShown(value);
    if (value > shown) setBump(bump + 1);
  }
  return bump;
}

/** Seuils différents à la descente et à la remontée : la barre ne clignote pas près du seuil. */
let compactHeader = false;
function readCompact() {
  const y = window.scrollY;
  if (compactHeader ? y < 40 : y > 110) compactHeader = !compactHeader;
  return compactHeader;
}

function subscribeScroll(onChange: () => void) {
  window.addEventListener('scroll', onChange, { passive: true });
  return () => window.removeEventListener('scroll', onChange);
}

export function Header({
  config,
  path,
  items,
  previewWindow,
}: {
  config: StoreConfig;
  path: string;
  items: Product[];
  previewWindow?: Window;
}) {
  const [search, setSearch] = useState(false);
  const [menu, setMenu] = useState(false);
  const [cart, setCart] = useState(false);
  const searchButton = useRef<HTMLButtonElement>(null);
  // Menus épinglés par un clic : on les ferme en cliquant ailleurs, avec
  // Échap, ou en choisissant un lien du menu.
  useEffect(() => {
    const doc = previewWindow?.document ?? document;
    const down = (event: Event) => {
      const target = event.target as Element | null;
      unpinMenus(doc, target?.closest('[data-pinned]'));
    };
    const click = (event: Event) => {
      const link = (event.target as Element | null)?.closest('a');
      if (link?.closest('[data-pinned]') && !link.matches('.mega-item > a'))
        unpinMenus(doc);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') unpinMenus(doc);
    };
    doc.addEventListener('pointerdown', down);
    doc.addEventListener('click', click);
    doc.addEventListener('keydown', key);
    return () => {
      doc.removeEventListener('pointerdown', down);
      doc.removeEventListener('click', click);
      doc.removeEventListener('keydown', key);
    };
  }, [previewWindow]);
  const menuButton = useRef<HTMLButtonElement>(null);
  const leagueNav = useRef<HTMLElement>(null);
  // Panneaux des championnats : décalés vers la gauche quand ils dépasseraient à
  // droite. Même masqués, ils créeraient sinon un défilement horizontal.
  useLayoutEffect(() => {
    const nav = leagueNav.current;
    if (!nav) return;
    const root = nav.ownerDocument.documentElement;
    const panels = [...nav.querySelectorAll<HTMLElement>('.league-panel')];
    const fit = () => {
      for (const panel of panels) {
        const left = panel.parentElement!.getBoundingClientRect().left - 6;
        const over = left + panel.offsetWidth - (root.clientWidth - 12);
        panel.style.setProperty(
          '--panel-shift',
          -Math.max(0, Math.ceil(over)) + 'px',
        );
      }
    };
    const observer = new ResizeObserver(fit);
    for (const element of [root, nav, ...panels]) observer.observe(element);
    fit();
    return () => observer.disconnect();
  });
  const query = useNavigation().search;
  const faqAvailable = config.sections.some(
    (section) => section.type === 'faq' && section.enabled,
  );
  const count = useShop((state) =>
    state.cart.reduce((sum, line) => sum + line.quantity, 0),
  );
  const scrolled = useSyncExternalStore(
    previewWindow
      ? (onChange) => {
          previewWindow.addEventListener('scroll', onChange, { passive: true });
          return () => previewWindow.removeEventListener('scroll', onChange);
        }
      : subscribeScroll,
    previewWindow ? () => previewWindow.scrollY > 110 : readCompact,
    () => false,
  );
  const subNav = buildSubNav(items, config.quickNavigation, {
    path,
    collection: query.get('collection') ?? '',
    league: query.get('league') ?? '',
    team: query.get('team') ?? '',
    region: query.get('region') ?? '',
    sort: query.get('tri') ?? '',
  });
  const [megaGroup, setMegaGroup] = useState(0);
  const favoriteCount = useShop((state) => state.favorites.length);
  const bump = useBump(count);
  const favoriteBump = useBump(favoriteCount);
  return (
    <header
      className={scrolled ? 'shop-header is-scrolled' : 'shop-header'}
      onKeyDown={(event) => {
        if (
          event.key !== 'Escape' ||
          (event.target instanceof Element && event.target.closest('dialog'))
        )
          return;
        event.currentTarget
          .querySelector('details[open]')
          ?.removeAttribute('open');
        if (search) {
          setSearch(false);
          searchButton.current?.focus();
        }
        if (menu) {
          setMenu(false);
          menuButton.current?.focus();
        }
      }}
    >
      {config.features.promotions && config.promotion && (
        <div className="promo">
          <Truck size={15} />
          {config.promotion}
        </div>
      )}
      <div className="header-inner wrap">
        <button
          className="icon mobile-menu"
          ref={menuButton}
          type="button"
          aria-label={accessibleLabel(config, 'menuOpen')}
          aria-expanded={menu}
          aria-controls="mobile-menu"
          onClick={() => {
            setMenu(!menu);
            setSearch(false);
          }}
        >
          {menu ? <X /> : <Menu />}
        </button>
        <Link
          className="header-brand"
          href="/"
          aria-label={config.name + ' — ' + accessibleLabel(config, 'home')}
          onClick={() => {
            setMenu(false);
            setSearch(false);
          }}
        >
          <Logo config={config} />
        </Link>
        <nav
          className="shop-nav"
          id="primary-navigation"
          aria-label={accessibleLabel(config, 'mainNavigation')}
        >
          {config.navigation.map((item) => {
            const link = (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.ariaLabel}
                aria-current={
                  path === 'catalogue' &&
                  query.size === 1 &&
                  new URL(
                    item.href,
                    'https://store.invalid',
                  ).searchParams.toString() === query.toString()
                    ? 'page'
                    : undefined
                }
                onClick={(event) => {
                  setMenu(false);
                  togglePinnedMenu(event);
                }}
              >
                {item.label}
              </Link>
            );
            const mega = buildMegaMenu(megaKind(item.href), items);
            if (!mega) return link;
            const current = Math.min(megaGroup, mega.groups.length - 1);
            const group = mega.groups[current];
            return (
              <div
                className="mega-item"
                key={item.href}
                onPointerLeave={(event) => {
                  setMegaGroup(0);
                  leaveMenu(event.currentTarget);
                }}
              >
                {link}
                <div className="mega-panel">
                  <div className="mega-rail" role="group" aria-label={item.label}>
                    {mega.groups.map((entry, index) => (
                      <Link
                        key={entry.href}
                        href={entry.href}
                        className={index === current ? 'on' : undefined}
                        onPointerEnter={() => setMegaGroup(index)}
                        onFocus={() => setMegaGroup(index)}
                        onClick={() => setMenu(false)}
                      >
                        {entry.label}
                        <ChevronRight size={15} aria-hidden="true" />
                      </Link>
                    ))}
                    <Link
                      className="mega-all"
                      href={mega.allHref}
                      onClick={() => setMenu(false)}
                    >
                      {mega.allLabel} <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                  <div className="mega-pane" key={group.href}>
                    <div className="mega-head">
                      <b>{group.label}</b>
                      <Link href={group.href}>
                        Voir la page {group.label}{' '}
                        <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    </div>
                    <ul className="mega-grid">
                      {group.rows.map((row) => (
                        <li key={row.href}>
                          <Link href={row.href} onClick={() => setMenu(false)}>
                            <MegaAvatar product={row.product} />
                            <span>
                              <strong>{row.label}</strong>
                              <small>{row.detail}</small>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
          <details
            className="header-popover"
            name="header-popovers"
            onPointerEnter={(event) => hoverHeaderMenu(event, true)}
            onPointerLeave={(event) => hoverHeaderMenu(event, false)}
          >
            <summary onClick={togglePinnedMenu}>Aide</summary>
            <div>
              <Link
                href="/chat"
                onClick={(event) => {
                  event.currentTarget.closest('details')?.removeAttribute('open');
                  setMenu(false);
                }}
              >
                Chat avec la boutique
              </Link>
              <Link
                href="/suivi"
                onClick={(event) =>
                  event.currentTarget
                    .closest('details')
                    ?.removeAttribute('open')
                }
              >
                Suivi de commande
              </Link>
              {config.features.sizes && (
                <Link
                  href="/guide-des-tailles"
                  onClick={(event) => {
                    event.currentTarget
                      .closest('details')
                      ?.removeAttribute('open');
                    setMenu(false);
                  }}
                >
                  Guide des tailles
                </Link>
              )}
              {faqAvailable && (
                <Link
                  href="/#questions"
                  onClick={(event) => {
                    event.currentTarget
                      .closest('details')
                      ?.removeAttribute('open');
                    setMenu(false);
                  }}
                >
                  Questions fréquentes
                </Link>
              )}
              <Link
                href="/mentions-legales"
                onClick={(event) => {
                  event.currentTarget
                    .closest('details')
                    ?.removeAttribute('open');
                  setMenu(false);
                }}
              >
                Mentions légales
              </Link>
            </div>
          </details>
          {config.features.promotions && config.promotion && (
            <details
              className="header-popover header-offers"
              name="header-popovers"
              onPointerEnter={(event) => hoverHeaderMenu(event, true)}
              onPointerLeave={(event) => hoverHeaderMenu(event, false)}
            >
              <summary onClick={togglePinnedMenu}>Offres</summary>
              <div>
                <p>
                  <Truck size={16} /> {config.promotion}
                </p>
                <Link
                  href="/catalogue"
                  onClick={(event) => {
                    event.currentTarget
                      .closest('details')
                      ?.removeAttribute('open');
                    setMenu(false);
                  }}
                >
                  Découvrir les maillots
                </Link>
              </div>
            </details>
          )}
        </nav>
        {menu && (
          <MobileMenu
            config={config}
            items={items}
            close={() => setMenu(false)}
            openCart={() => {
              setMenu(false);
              setCart(true);
            }}
          />
        )}
        <div className="header-actions">
          <ThemeToggle config={config} />
          {config.features.search && (
            <button
              className="icon search-icon"
              ref={searchButton}
              aria-label={accessibleLabel(config, 'search')}
              aria-haspopup="dialog"
              aria-expanded={search}
              aria-controls="header-search"
              onClick={() => {
                setSearch(!search);
                setMenu(false);
              }}
            >
              {search ? <X /> : <Search />}
            </button>
          )}
          {config.features.favorites && (
            <Link
              className="icon secondary-icon"
              aria-label={accessibleLabel(config, 'favorites')}
              href="/favoris"
            >
              <Heart />
              {favoriteCount > 0 && (
                <span
                  key={favoriteBump}
                  className={
                    favoriteBump ? 'fav-count is-bump' : 'fav-count'
                  }
                  aria-hidden="true"
                >
                  {favoriteCount}
                </span>
              )}
            </Link>
          )}
          <Link
            className="icon account-icon"
            aria-label={accessibleLabel(config, 'account')}
            href="/compte"
          >
            <UserRound />
          </Link>
          <button
            className="icon bag-icon"
            type="button"
            aria-label={accessibleLabel(config, 'cart') + ', ' + count + ' article(s)'}
            aria-haspopup="dialog"
            aria-expanded={cart}
            onClick={() => {
              setCart(true);
              setMenu(false);
            }}
          >
            <ShoppingBag />
            <b>Panier</b>
            <span key={bump} className={bump ? 'cart-count is-bump' : 'cart-count'}>
              {count}
            </span>
          </button>
        </div>
      </div>
      {search && <SearchOverlay items={items} close={() => setSearch(false)} />}
      {cart && (
        <CartOverlay
          items={items}
          close={() => setCart(false)}
          promotion={config.features.promotions ? config.promotion : ''}
          promotionsEnabled={config.features.promotions}
        />
      )}
      {(path === '' || path === 'catalogue') &&
        config.features.leagueNav &&
        !!config.quickNavigation.length && (
          <nav
            ref={leagueNav}
            className="league-nav wrap"
            aria-label={subNav.label}
          >
            {subNav.entries.map((entry) => (
              <div className="league-item" key={entry.href}>
                <Link
                  href={entry.href}
                  aria-current={entry.active ? 'page' : undefined}
                >
                  {entry.label}
                </Link>
                {!!entry.rows.length && (
                  <div
                    className="league-panel"
                    style={
                      {
                        '--cols': Math.min(3, entry.rows.length),
                      } as CSSProperties
                    }
                  >
                    <div className="league-panel-head">
                      <b>{entry.label}</b>
                      <Link href={entry.href}>
                        Voir la page <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    </div>
                    <ul>
                      {entry.rows.map((row) => (
                        <li key={row.href}>
                          <Link href={row.href}>
                            <MegaAvatar product={row.product} />
                            <span>
                              <strong>{row.label}</strong>
                              <small>{row.detail}</small>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </nav>
        )}
    </header>
  );
}

const paymentMethods = [
  ['Visa', '/images/brands/visa.svg'],
  ['Mastercard', '/images/brands/mastercard.svg'],
  ['Apple Pay', '/images/brands/applepay.svg'],
  ['Google Pay', '/images/brands/googlepay.svg'],
  ['Klarna', '/images/brands/klarna.svg'],
  ['Oney', '/images/brands/oney.svg'],
  ['PayPal', '/images/brands/paypal.svg'],
] as const;

const carrierLogos: Record<string, string> = {
  DHL: '/images/brands/dhl.svg',
  UPS: '/images/brands/ups.svg',
};

const socialLinks = [
  ['TikTok', '/images/brands/tiktok.svg', 'https://www.tiktok.com'],
  ['Instagram', '/images/brands/instagram.svg', 'https://www.instagram.com'],
] as const;

function BrandLogo({ name, src }: { name: string; src: string }) {
  return (
    <>
      <Image
        className="brand-logo"
        src={src}
        alt=""
        width={36}
        height={22}
        unoptimized
      />
      <span className="sr-only">{name}</span>
    </>
  );
}

export function Footer({ config }: { config: StoreConfig }) {
  const [subscribed, setSubscribed] = useState(false);
  const faqAvailable = config.sections.some(
    (section) => section.type === 'faq' && section.enabled,
  );
  const faqHref = faqAvailable ? '/#questions' : '/suivi';
  const reassurance = [
    {
      icon: Truck,
      title:
        config.features.promotions && config.promotion
          ? config.promotion
          : 'Livraison suivie',
      detail: 'Suivi en ligne',
      href: '/catalogue',
    },
    {
      icon: Lock,
      title: 'Paiement simulé',
      detail: 'Aucun débit réel (maquette)',
      href: faqHref,
    },
    {
      icon: RotateCcw,
      title: 'Retours et échanges',
      detail: 'Simulés pour la maquette',
      href: faqHref,
    },
    {
      icon: MessageCircle,
      title: 'Une question ?',
      detail: 'Suivi de commande en ligne',
      href: '/suivi',
    },
  ];
  return (
    <footer className="shop-footer">
      <div className="footer-reassure">
        <div className="wrap">
          {reassurance.map(({ icon: Icon, title, detail, href }) => (
            <Link className="reassure-card" href={href} key={title}>
              <span className="reassure-icon">
                <Icon size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>{title}</strong>
                <small>{detail}</small>
              </span>
            </Link>
          ))}
        </div>
      </div>
      <div className="wrap footer-grid">
        <div className="footer-brand">
          <Link href="/">
            <Logo config={config} />
          </Link>
          <p>Maillots et tenues de football.</p>
          <div className="footer-social">
            {socialLinks.map(([name, logo, href]) => (
              <a
                key={name}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={name + ' (' + accessibleLabel(config, 'newWindow') + ')'}
                title={name}
              >
                <Image
                  className="social-logo"
                  src={logo}
                  alt=""
                  width={18}
                  height={18}
                  unoptimized
                />
              </a>
            ))}
          </div>
        </div>
        <div>
          <h2>Boutique</h2>
          {config.navigation.map((item) => (
            <Link key={item.href} href={item.href} aria-label={item.ariaLabel}>
              {item.label}
            </Link>
          ))}
        </div>
        <div>
          <h2>Informations</h2>
          <Link href="/livraison-retours">Livraison &amp; Retours</Link>
          <Link href="/mentions-legales">Mentions légales</Link>
          <Link href="/rgpd">RGPD</Link>
          <Link href="/cgv">CGV</Link>
          <Link href="/cookies">Cookies</Link>
          <Link href="/cookies#gerer">Gérer mes cookies</Link>
        </div>
        <div>
          <h2>Aide</h2>
          {config.features.sizes && (
            <Link href="/guide-des-tailles">Guide des tailles</Link>
          )}
          <Link href="/contact">Contactez-nous</Link>
          <Link href="/suivi">Suivre ma commande</Link>
          {faqAvailable && <Link href="/#questions">Questions fréquentes</Link>}
        </div>
        {config.features.newsletter && (
          <div className="footer-news">
            <h2>Les nouveautés par e-mail</h2>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setSubscribed(true);
              }}
            >
              <input
                type="email"
                placeholder="Ton adresse e-mail"
                aria-label={accessibleLabel(config, 'newsletter')}
                required
              />
              <button className="button accent">OK</button>
            </form>
            {subscribed && <small role="status">Inscription simulée.</small>}
          </div>
        )}
      </div>
      <div className="footer-pay">
        <div className="wrap">
          <div className="pay-group">
            <b>Moyens de paiement</b>
            <ul aria-label={accessibleLabel(config, 'paymentMethods')}>
              {paymentMethods.map(([name, logo]) => (
                <li key={name} className="logo-chip" title={name}>
                  <BrandLogo name={name} src={logo} />
                </li>
              ))}
            </ul>
          </div>
          <div className="pay-group">
            <b>Modes de livraison</b>
            <ul aria-label={accessibleLabel(config, 'deliveryMethods')}>
              {carriers.map((name) =>
                carrierLogos[name] ? (
                  <li key={name} className="logo-chip" title={name}>
                    <BrandLogo name={name} src={carrierLogos[name]} />
                  </li>
                ) : (
                  <li
                    key={name}
                    className="logo-chip carrier-chip"
                    title={name}
                    data-carrier={name}
                  >
                    {name === 'GOFO' ? (
                      <strong>{name}</strong>
                    ) : (
                      <>
                        <Package size={17} aria-hidden="true" />
                        <span className="sr-only">{name}</span>
                      </>
                    )}
                  </li>
                ),
              )}
            </ul>
          </div>
          <div className="footer-credits">
            <p>© 2026 {config.name}. Tous droits réservés.</p>
            <p className="footer-author">Maquette vitrine réalisée par Franklin V.</p>
            <div className="footer-extra">
              <Link href="/credits-photos">Crédits photos</Link>
              <Link href="/demo">Accès démonstration</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

/**
 * Fil d'Ariane : Accueil › parents › page courante. « trail » liste les
 * parents cliquables ; « children » est la page courante (ou une suite de liens).
 */
export function Crumb({
  children,
  trail = [],
}: {
  children: ReactNode;
  trail?: [label: string, href: string][];
}) {
  const config = useShop((state) => state.config);
  return (
    <nav className="crumb" aria-label={accessibleLabel(config, 'breadcrumb')}>
      <Link href="/">Accueil</Link>
      {trail.map(([label, href]) => (
        <span className="crumb-step" key={href}>
          <ChevronRight size={14} aria-hidden="true" />
          <Link href={href}>{label}</Link>
        </span>
      ))}
      <ChevronRight size={14} aria-hidden="true" />
      {typeof children === 'string' ? (
        <span aria-current="page">{children}</span>
      ) : (
        children
      )}
    </nav>
  );
}
