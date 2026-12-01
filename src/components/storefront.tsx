'use client';

import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowDown,
  ArrowUpRight,
  BadgeCheck,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Heart,
  Menu,
  Minus,
  PackageCheck,
  Plus,
  Search,
  Shirt,
  ShoppingBag,
  SlidersHorizontal,
  Truck,
  UserRound,
  X,
} from 'lucide-react';
import { catalog, useShop } from '@/commerce/store';
import { motion, useReducedMotion } from 'motion/react';
import {
  delivery,
  euros,
  products,
  total,
  type Product,
} from '@/commerce/data';
import type { Section, StoreConfig } from '@/commerce/config';
import { Logo, ProductImage, theme, useLocalShop } from './shared';

const collectionCards = [
  {
    title: 'Clubs',
    detail: 'Les couleurs du club',
    style: 'clubs',
    product: products[0],
  },
  {
    title: 'Nations',
    detail: 'Les sélections nationales',
    style: 'nations',
    product: products[3],
  },
  {
    title: 'Rétro',
    detail: 'Les maillots cultes',
    style: 'retro',
    product: products[5],
  },
  {
    title: 'Enfants',
    detail: 'Pour les plus jeunes',
    style: 'kids',
    product: products[7],
  },
];

function Header({ config }: { config: StoreConfig }) {
  const [search, setSearch] = useState(false);
  const [menu, setMenu] = useState(false);
  const count = useShop((state) =>
    state.cart.reduce((sum, line) => sum + line.quantity, 0),
  );
  return (
    <header className="shop-header">
      {config.features.promotions && config.promotion && (
        <div className="promo">
          <Truck size={15} />
          {config.promotion}
        </div>
      )}
      <div className="header-inner wrap">
        <button
          className="icon mobile-menu"
          type="button"
          aria-label="Menu"
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
        <Link href="/" aria-label={config.name + ' — Accueil'}>
          <Logo config={config} />
        </Link>
        <nav
          className={menu ? 'shop-nav open' : 'shop-nav'}
          aria-label="Navigation principale"
        >
          {config.navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMenu(false)}
            >
              {item.label}
            </Link>
          ))}
          {config.features.favorites && (
            <Link
              className="mobile-nav-link"
              href="/favoris"
              onClick={() => setMenu(false)}
            >
              Favoris
            </Link>
          )}
          <Link
            className="mobile-nav-link"
            href="/suivi"
            onClick={() => setMenu(false)}
          >
            Suivi de commande
          </Link>
        </nav>
        <div className="header-actions">
          {config.features.search && (
            <button
              className="icon"
              aria-label="Rechercher"
              aria-expanded={search}
              onClick={() => setSearch(!search)}
            >
              {search ? <X /> : <Search />}
            </button>
          )}
          {config.features.favorites && (
            <Link
              className="icon secondary-icon"
              aria-label="Favoris"
              href="/favoris"
            >
              <Heart />
            </Link>
          )}
          <Link
            className="icon secondary-icon"
            aria-label="Suivi de commande"
            href="/suivi"
          >
            <UserRound />
          </Link>
          <Link
            className="icon bag-icon"
            aria-label={'Panier, ' + count + ' article(s)'}
            href="/panier"
          >
            <ShoppingBag />
            <span>{count}</span>
          </Link>
        </div>
      </div>
      {search && (
        <form className="search-bar wrap" action="/catalogue" role="search">
          <input
            autoFocus
            aria-label="Rechercher un produit"
            name="q"
            placeholder="Rechercher un maillot, un club…"
          />
          <button className="button dark">Rechercher</button>
        </form>
      )}
    </header>
  );
}

function Hero({
  section,
  product,
  collections,
}: {
  section: Section;
  product: Product;
  collections: boolean;
}) {
  return (
    <section className={'hero hero-' + section.variant}>
      <div className="hero-copy">
        <p className="eyebrow hero-label">
          <span /> COLLECTION FOOTBALL
        </p>
        <h1>
          {section.title.split('\n').map((line, index) => (
            <span key={index}>{line}</span>
          ))}
        </h1>
        <p className="hero-description">{section.subtitle}</p>
        <div className="hero-actions">
          <Link href="/catalogue" className="button accent">
            Découvrir les maillots
          </Link>
          {collections && (
            <Link href="#collections" className="hero-secondary">
              <ArrowDown size={16} /> Les collections
            </Link>
          )}
        </div>
      </div>
      <Link
        href={'/produit/' + product.id}
        className="hero-visual"
        aria-label={'Découvrir le ' + product.name}
      >
        <span className="pitch pitch-outer" />
        <span className="pitch pitch-inner" />
        <span className="hero-visual-text" aria-hidden="true">
          PARIS
        </span>
        <div className="hero-shirt">
          <ProductImage product={product} priority />
        </div>
        <div className="hero-caption">
          <span>
            <small>À LA UNE</small>
            {product.name}
          </span>
          <ArrowUpRight size={20} />
        </div>
      </Link>
    </section>
  );
}

function ProductCard({
  product,
  config,
}: {
  product: Product;
  config: StoreConfig;
}) {
  const favorite = useShop((state) => state.favorites.includes(product.id));
  const toggle = useShop((state) => state.favorite);
  return (
    <article className="product-card">
      <div className="card-media">
        <Link href={'/produit/' + product.id} aria-label={product.name}>
          <ProductImage product={product} />
        </Link>
        {product.badge && <span className="badge">{product.badge}</span>}
        {config.features.favorites && (
          <button
            className={'icon heart ' + (favorite ? 'active' : '')}
            aria-label={
              (favorite ? 'Retirer des favoris : ' : 'Ajouter aux favoris : ') +
              product.name
            }
            aria-pressed={favorite}
            onClick={() => toggle(product.id)}
          >
            <Heart size={18} />
          </button>
        )}
        {!product.image && <span className="temporary">Visuel temporaire</span>}
      </div>
      <div className="card-info">
        <p className="eyebrow">{product.team}</p>
        <Link href={'/produit/' + product.id}>{product.name}</Link>
        <div className="price">
          {euros(product.price)}{' '}
          {config.features.promotions && product.previousPrice && (
            <del>{euros(product.previousPrice)}</del>
          )}
        </div>
      </div>
    </article>
  );
}

function ProductGrid({
  items,
  config,
}: {
  items: Product[];
  config: StoreConfig;
}) {
  return (
    <div className="product-grid">
      {items.map((product) => (
        <ProductCard key={product.id} product={product} config={config} />
      ))}
    </div>
  );
}

const faqs = [
  [
    'Comment choisir ma taille ?',
    'Le guide des tailles est disponible sur chaque fiche produit.',
  ],
  [
    'Puis-je ajouter un flocage ?',
    'Choisis un nom et un numéro sur les fiches qui proposent la personnalisation.',
  ],
  [
    'Comment suivre ma commande ?',
    'Ouvre le suivi de commande et utilise le numéro affiché lors de ta confirmation.',
  ],
];

export function Home({
  config,
  items,
}: {
  config: StoreConfig;
  items: Product[];
}) {
  const sections: Record<Section['type'], (section: Section) => ReactNode> = {
    hero: (section) => (
      <Hero
        section={section}
        product={items[0]}
        collections={config.sections.some(
          (item) => item.type === 'collections' && item.enabled,
        )}
      />
    ),
    collections: (section) => (
      <section id="collections" className="home-section">
        <SectionTitle section={section} />
        <div className="collection-grid">
          {collectionCards.map((card) => (
            <Link
              key={card.title}
              href={'/catalogue?collection=' + encodeURIComponent(card.title)}
              className={'collection-card ' + card.style}
            >
              <div className="collection-image" aria-hidden="true">
                <ProductImage
                  product={
                    items.find((item) => item.id === card.product.id) ??
                    card.product
                  }
                />
              </div>
              <div className="collection-copy">
                <small>{card.detail}</small>
                <strong>{card.title}</strong>
              </div>
              <span className="collection-icon">
                <ArrowUpRight size={17} />
              </span>
            </Link>
          ))}
        </div>
        <div className="collection-filters">
          {[
            ['Maillots', 'Maillots'],
            ['Entraînement', 'Entraînement'],
            ['Survêtements', 'Survêtements'],
            ['Kits enfant', 'Kits enfant'],
          ].map(([label, category]) => (
            <Link
              className="button outline"
              key={category}
              href={'/catalogue?category=' + encodeURIComponent(category)}
            >
              {label}
            </Link>
          ))}
        </div>
      </section>
    ),
    bestsellers: (section) => (
      <section className="home-section">
        <SectionTitle section={section} href="/catalogue" />
        <ProductGrid items={items.slice(0, 4)} config={config} />
      </section>
    ),
    new: (section) => (
      <section className="home-section">
        <SectionTitle section={section} href="/catalogue?tri=nouveau" />
        <ProductGrid
          items={[items[1], ...items.slice(8, 11)]}
          config={config}
        />
      </section>
    ),
    benefits: (section) => (
      <section className="benefits" aria-label={section.title}>
        {[
          [Truck, 'Livraison suivie', 'Suivi disponible après expédition'],
          [Shirt, 'Flocage personnalisé', 'Ajoute ton nom et ton numéro'],
          [
            CircleHelp,
            'Guide des tailles',
            'Consulte les mesures avant de choisir',
          ],
        ]
          .filter(
            (_, index) =>
              index === 0 ||
              (index === 1
                ? config.features.personalization
                : config.features.sizes),
          )
          .map(([Icon, title, copy]) => {
            const BenefitIcon = Icon as typeof Truck;
            return (
              <div key={String(title)}>
                <BenefitIcon />
                <span>
                  <b>{String(title)}</b>
                  <small>{String(copy)}</small>
                </span>
              </div>
            );
          })}
      </section>
    ),
    reviews: (section) =>
      config.features.reviews && (
        <section className="home-section">
          <SectionTitle section={section} />
          <div className="review-grid">
            {[
              ['Camille', 'Le guide m’a aidé à choisir ma taille.'],
              ['Alex', 'Le flocage rend très bien sur le maillot.'],
              ['Lou', 'J’ai trouvé facilement le modèle que je cherchais.'],
            ].map(([name, copy]) => (
              <article key={name}>
                <span aria-label="5 étoiles">★★★★★</span>
                <p>{copy}</p>
                <small>{name} · Avis fictif</small>
              </article>
            ))}
          </div>
        </section>
      ),
    faq: (section) => (
      <section className="home-section faq">
        <SectionTitle section={section} />
        {faqs.map(([question, answer]) => (
          <details key={question}>
            <summary>
              {question}
              <Plus size={18} />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </section>
    ),
  };
  return (
    <div className="wrap home">
      {config.sections
        .filter((section) => section.enabled)
        .toSorted((a, b) => a.position - b.position)
        .map((section) => (
          <div key={section.id} data-variant={section.variant}>
            {sections[section.type](section)}
          </div>
        ))}
    </div>
  );
}

function SectionTitle({ section, href }: { section: Section; href?: string }) {
  return (
    <div className="section-title">
      <div>
        {section.subtitle && (
          <p className="eyebrow">
            <span /> {section.subtitle}
          </p>
        )}
        <h2>{section.title}</h2>
      </div>
      {href && (
        <Link className="text-link" href={href}>
          Tout voir <ChevronRight size={16} />
        </Link>
      )}
    </div>
  );
}

function Footer({ config }: { config: StoreConfig }) {
  const [subscribed, setSubscribed] = useState(false);
  return (
    <footer className="shop-footer">
      <div className="wrap footer-grid">
        <div>
          <Link href="/">
            <Logo config={config} />
          </Link>
          <p>Maillots et tenues de football.</p>
          <small>
            Maquette e-commerce · Photos JLSHOP et illustrations temporaires
          </small>
        </div>
        <div>
          <h2>Boutique</h2>
          <Link href="/catalogue">Tous les articles</Link>
          <Link href="/suivi">Suivre une commande</Link>
          <Link href="/demo">Accès démonstration</Link>
        </div>
        {config.features.newsletter && (
          <div>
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
                aria-label="Adresse e-mail newsletter"
                required
              />
              <button className="button accent">OK</button>
            </form>
            {subscribed && <small role="status">Inscription simulée.</small>}
          </div>
        )}
      </div>
    </footer>
  );
}

function Crumb({ children }: { children: ReactNode }) {
  return (
    <div className="crumb">
      <Link href="/">Accueil</Link>
      <ChevronRight size={14} />
      {children}
    </div>
  );
}

function Catalog({ config, items }: { config: StoreConfig; items: Product[] }) {
  const search = useSearchParams();
  const filters = Object.fromEntries(search);
  function filter(key: string, value: string) {
    const query = new URLSearchParams(location.search);
    if (value) query.set(key, value);
    else query.delete(key);
    window.history.replaceState(
      null,
      '',
      '/catalogue' + (query.size ? '?' + query.toString() : ''),
    );
  }
  const dimensions = [
    {
      key: 'collection',
      label: 'Collection',
      options: [...new Set(items.map((item) => item.collection))],
    },
    {
      key: 'team',
      label: 'Équipe',
      options: [...new Set(items.map((item) => item.team))],
    },
    {
      key: 'league',
      label: 'Championnat',
      options: [...new Set(items.map((item) => item.league))],
    },
    {
      key: 'category',
      label: 'Catégorie',
      options: [...new Set(items.map((item) => item.category))],
    },
    {
      key: 'sizes',
      label: 'Taille',
      options: [...new Set(items.flatMap((item) => item.sizes))],
    },
    { key: 'price', label: 'Prix maximal', options: ['30', '35', '40', '45'] },
  ] as const;
  const normalize = (value: string) =>
    value
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '');
  const shown = items.filter((item) => {
    const query = config.features.search
      ? normalize(filters.q ?? '').trim()
      : '';
    return (
      (!query ||
        query
          .split(/\s+/)
          .every((word) =>
            normalize(
              [item.name, item.team, item.category, item.collection].join(' '),
            ).includes(word),
          )) &&
      dimensions.every(
        ({ key }) =>
          !filters[key] ||
          (key === 'sizes'
            ? item.sizes.includes(filters[key])
            : key === 'price'
              ? item.price <= Number(filters[key])
              : item[key] === filters[key]),
      )
    );
  });
  if (filters.tri === 'prix-asc') shown.sort((a, b) => a.price - b.price);
  if (filters.tri === 'prix-desc') shown.sort((a, b) => b.price - a.price);
  if (filters.tri === 'nouveau')
    shown.sort(
      (a, b) =>
        Number(b.id === 'psg-jordan') - Number(a.id === 'psg-jordan') ||
        items.indexOf(b) - items.indexOf(a),
    );
  return (
    <div className="wrap inner-page">
      <Crumb>Catalogue</Crumb>
      <h1>{filters.collection || 'Tous les maillots'}</h1>
      <div className="catalog-controls">
        {config.features.search && (
          <label className="search-input">
            <Search size={18} />
            <input
              type="search"
              aria-label="Rechercher dans le catalogue"
              placeholder="Chercher un maillot…"
              value={filters.q ?? ''}
              onChange={(event) => filter('q', event.target.value)}
            />
          </label>
        )}
        <label className="inline-label">
          Trier
          <select
            value={filters.tri ?? ''}
            onChange={(event) => filter('tri', event.target.value)}
          >
            <option value="">Popularité</option>
            <option value="nouveau">Nouveautés</option>
            <option value="prix-asc">Prix croissant</option>
            <option value="prix-desc">Prix décroissant</option>
          </select>
        </label>
      </div>
      <div className="filters">
        <SlidersHorizontal size={17} />
        {dimensions.map(({ key, label, options }) => (
          <label key={key}>
            {label}
            <select
              value={filters[key] ?? ''}
              onChange={(event) => filter(key, event.target.value)}
            >
              <option value="">Tout</option>
              {options.map((option) => (
                <option key={option} value={option}>
                  {option}
                  {key === 'price' ? ' €' : ''}
                </option>
              ))}
            </select>
          </label>
        ))}
        <button
          className="text-link"
          onClick={() => window.history.replaceState(null, '', '/catalogue')}
        >
          Réinitialiser
        </button>
      </div>
      <p className="result-count" role="status">
        {shown.length} article(s)
      </p>
      {shown.length ? (
        <ProductGrid items={shown} config={config} />
      ) : (
        <p>Aucun résultat.</p>
      )}
    </div>
  );
}

function ProductPage({
  product,
  config,
  items,
}: {
  product: Product;
  config: StoreConfig;
  items: Product[];
}) {
  const add = useShop((state) => state.add);
  const reduceMotion = useReducedMotion();
  const [size, setSize] = useState('');
  const [qty, setQty] = useState(1);
  const [printing, setPrinting] = useState(false);
  const [added, setAdded] = useState(false);
  const [detail, setDetail] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!size) return;
    const data = new FormData(event.currentTarget);
    const custom =
      printing && config.features.personalization
        ? [data.get('name'), data.get('number')].join(' ').trim().toUpperCase()
        : '';
    add({
      key: JSON.stringify([product.id, size, custom]),
      product: product.id,
      name: product.name,
      supplier: product.supplier,
      size,
      quantity: qty,
      unitPrice: product.price + (custom ? 7 : 0),
      printing: custom,
    });
    setAdded(true);
  }
  return (
    <div className="wrap inner-page">
      <Crumb>
        <Link href="/catalogue">Catalogue</Link>
        <ChevronRight size={14} />
        {product.team}
      </Crumb>
      <div className="product-detail">
        <div>
          <div className={'detail-image ' + (detail ? 'zoomed' : '')}>
            <ProductImage product={product} priority />
            {!product.image && (
              <span className="temporary">Visuel temporaire</span>
            )}
          </div>
          <div className="gallery-controls">
            <button
              className="button outline"
              aria-pressed={!detail}
              onClick={() => setDetail(false)}
            >
              Vue générale
            </button>
            <button
              className="button outline"
              aria-pressed={detail}
              onClick={() => setDetail(true)}
            >
              Détail
            </button>
          </div>
        </div>
        <div className="product-description">
          <p className="eyebrow">
            {product.team} · {product.league}
          </p>
          <h1>{product.name}</h1>
          <p className="price">
            {euros(product.price)}{' '}
            {config.features.promotions && product.previousPrice && (
              <del>{euros(product.previousPrice)}</del>
            )}
          </p>
          <form className="stack" onSubmit={submit}>
            <fieldset>
              <legend>Taille</legend>
              <div className="sizes">
                {product.sizes.map((value) => (
                  <label key={value}>
                    <input
                      type="radio"
                      name="size"
                      value={value}
                      required
                      checked={size === value}
                      onChange={() => {
                        setSize(value);
                        setAdded(false);
                      }}
                    />
                    <span>{value}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            {config.features.sizes && (
              <details>
                <summary>
                  Guide des tailles <ChevronDown size={16} />
                </summary>
                <p>
                  {product.category === 'Kits enfant'
                    ? 'Âge indicatif : choisis selon la taille de l’enfant.'
                    : 'Tour de poitrine indicatif : S 88–96 cm, M 96–104 cm, L 104–112 cm, XL 112–120 cm, XXL 120–128 cm.'}
                </p>
              </details>
            )}
            {config.features.personalization && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={printing}
                  onChange={(event) => setPrinting(event.target.checked)}
                />{' '}
                Ajouter un flocage (+7 €)
              </label>
            )}
            {printing && config.features.personalization && (
              <div className="two-fields">
                <label>
                  Nom
                  <input name="name" maxLength={14} required />
                </label>
                <label>
                  Numéro
                  <input
                    name="number"
                    inputMode="numeric"
                    pattern="[0-9]{1,2}"
                    required
                  />
                </label>
              </div>
            )}
            <div className="buy-row">
              <Quantity
                value={qty}
                setValue={(value) => setQty(Math.max(1, value))}
              />
              <button className="button dark">
                <ShoppingBag size={18} /> Ajouter au panier
              </button>
            </div>
            {added && (
              <motion.p
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: reduceMotion ? 0 : 0.18 }}
                className="notice"
                role="status"
              >
                Article ajouté. <Link href="/panier">Voir le panier</Link>
              </motion.p>
            )}
          </form>
          <details>
            <summary>
              Livraison et retours <ChevronDown size={16} />
            </summary>
            <p>
              La livraison et les retours sont simulés pour la maquette. Les
              frais sont indiqués dans le panier.
            </p>
          </details>
        </div>
      </div>
      <section className="home-section">
        <h2>À découvrir aussi</h2>
        <ProductGrid
          items={items.filter((item) => item.id !== product.id).slice(0, 4)}
          config={config}
        />
      </section>
    </div>
  );
}

function Quantity({
  value,
  setValue,
}: {
  value: number;
  setValue: (value: number) => void;
}) {
  return (
    <div className="qty">
      <button
        type="button"
        className="icon"
        aria-label="Diminuer la quantité"
        onClick={() => setValue(value - 1)}
      >
        <Minus size={16} />
      </button>
      <output aria-label="Quantité">{value}</output>
      <button
        type="button"
        className="icon"
        aria-label="Augmenter la quantité"
        onClick={() => setValue(value + 1)}
      >
        <Plus size={16} />
      </button>
    </div>
  );
}

function Basket({
  config,
  checkout,
  items,
}: {
  config: StoreConfig;
  checkout: boolean;
  items: Product[];
}) {
  const lines = useShop((state) => state.cart);
  const quantity = useShop((state) => state.quantity);
  const order = useShop((state) => state.checkout);
  const router = useRouter();
  const subtotal = total(lines);
  const fees = delivery(subtotal, config.features.promotions);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const id = order(String(data.get('customer')), String(data.get('email')));
    if (id) router.push('/suivi?id=' + id + '&confirmation=1');
  }
  return (
    <div className="wrap inner-page">
      <Crumb>{checkout ? 'Commande' : 'Panier'}</Crumb>
      <h1>{checkout ? 'Commande de démonstration' : 'Ton panier'}</h1>
      {!lines.length ? (
        <div className="empty">
          <ShoppingBag />
          <p>Ton panier est vide.</p>
          <Link className="button dark" href="/catalogue">
            Voir les maillots
          </Link>
        </div>
      ) : (
        <div className="basket-grid">
          <div>
            {lines.map((line) => {
              const product = items.find((item) => item.id === line.product);
              return (
                <article className="line-item" key={line.key}>
                  {product && (
                    <div className="line-image">
                      <ProductImage product={product} />
                    </div>
                  )}
                  <div>
                    <Link href={'/produit/' + line.product}>
                      <strong>{line.name}</strong>
                    </Link>
                    <p>
                      Taille {line.size}
                      {line.printing ? ' · ' + line.printing : ''}
                    </p>
                    <Quantity
                      value={line.quantity}
                      setValue={(value) => quantity(line.key, value)}
                    />
                    <button
                      className="text-link"
                      onClick={() => quantity(line.key, 0)}
                    >
                      Supprimer
                    </button>
                  </div>
                  <strong>{euros(line.quantity * line.unitPrice)}</strong>
                </article>
              );
            })}
          </div>
          <aside className="panel stack">
            <h2>Récapitulatif</h2>
            <div className="spread">
              <span>Sous-total</span>
              <span>{euros(subtotal)}</span>
            </div>
            <div className="spread">
              <span>Livraison</span>
              <span>{fees ? euros(fees) : 'Offerte'}</span>
            </div>
            <div className="spread">
              <strong>Total</strong>
              <strong>{euros(subtotal + fees)}</strong>
            </div>
            {checkout ? (
              <form className="stack" onSubmit={submit}>
                <label>
                  Nom complet
                  <input name="customer" required autoComplete="name" />
                </label>
                <label>
                  Adresse e-mail
                  <input
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                  />
                </label>
                <p>Commande fictive, sans paiement.</p>
                <button className="button dark">
                  Confirmer la commande fictive
                </button>
              </form>
            ) : (
              <Link className="button dark" href="/commande">
                Passer la commande
              </Link>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

function Tracking({ config }: { config: StoreConfig }) {
  const orders = useShop((state) => state.orders);
  const recent = useShop((state) => state.recent);
  const [id, setId] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    const orderId = query.get('id') ?? '';
    queueMicrotask(() => {
      setId(orderId);
      setSubmitted(orderId);
      setConfirmed(query.get('confirmation') === '1');
    });
  }, []);
  const order = orders.find((item) => item.id === submitted);
  return (
    <div className="wrap inner-page narrow">
      <Crumb>Suivi</Crumb>
      <h1>Suivi de commande</h1>
      {confirmed && order && (
        <p className="notice" role="status">
          <BadgeCheck size={18} /> Commande fictive confirmée. Référence{' '}
          {order.id}.
        </p>
      )}
      <form
        className="search-bar panel"
        onSubmit={(event) => {
          event.preventDefault();
          setConfirmed(false);
          setSubmitted(id.trim().toUpperCase());
        }}
      >
        <input
          placeholder="Ex. JL-1001"
          aria-label="Numéro de commande"
          value={id}
          onChange={(event) => setId(event.target.value)}
          required
        />
        <button className="button dark">Suivre</button>
      </form>
      {recent.length > 0 && (
        <p>
          Dernières commandes sur cet appareil&nbsp;{' '}
          {recent.map((value) => (
            <button
              className="text-link"
              key={value}
              onClick={() => {
                setId(value);
                setSubmitted(value);
                setConfirmed(false);
              }}
            >
              {value}
            </button>
          ))}
        </p>
      )}
      {submitted &&
        (order ? (
          <article className="panel stack">
            <h2>{order.id}</h2>
            <p>{order.status}</p>
            {config.features.tracking && order.tracking && (
              <p>
                <PackageCheck size={18} /> {order.carrier} · {order.tracking}
              </p>
            )}
            {order.lines.map((line) => (
              <p key={line.key}>
                {line.quantity} × {line.name} · {line.size}
              </p>
            ))}
          </article>
        ) : (
          <p role="status">Commande introuvable.</p>
        ))}
    </div>
  );
}

export function Storefront({ path }: { path: string }) {
  useLocalShop();
  const config = useShop((state) => state.config);
  const overrides = useShop((state) => state.overrides);
  const favorites = useShop((state) => state.favorites);
  const items = useMemo(() => catalog(overrides), [overrides]);
  const product = items.find((item) => path === 'produit/' + item.id);
  useEffect(() => {
    document
      .querySelector<HTMLLinkElement>('link[rel="icon"]')
      ?.setAttribute('href', config.favicon);
  }, [config.favicon]);
  let page: ReactNode = <Home config={config} items={items} />;
  if (product)
    page = (
      <ProductPage
        key={product.id}
        product={product}
        config={config}
        items={items}
      />
    );
  if (path === 'catalogue') page = <Catalog config={config} items={items} />;
  if (path === 'panier' || path === 'commande')
    page = (
      <Basket config={config} checkout={path === 'commande'} items={items} />
    );
  if (path === 'suivi') page = <Tracking config={config} />;
  if (path === 'favoris')
    page = (
      <div className="wrap inner-page">
        <Crumb>Favoris</Crumb>
        <h1>Favoris</h1>
        {!config.features.favorites ? (
          <p>Les favoris sont désactivés.</p>
        ) : favorites.length ? (
          <ProductGrid
            items={items.filter((item) => favorites.includes(item.id))}
            config={config}
          />
        ) : (
          <p>Tu n’as pas encore de favoris.</p>
        )}
      </div>
    );
  if (path === 'demo')
    page = (
      <div className="wrap inner-page narrow">
        <Crumb>Démonstration</Crumb>
        <h1>Démo JLSHOP</h1>
        <div className="stack">
          {[
            ['/', 'Boutique'],
            ['/admin/commandes', 'Gestion des commandes'],
            ['/admin/catalog-assistant', 'Assistant catalogue'],
            ['/admin/settings/storefront', 'Configuration de la boutique'],
          ].map(([href, label]) => (
            <Link key={href} href={href} className="panel spread">
              {label}
              <ChevronRight size={18} />
            </Link>
          ))}
        </div>
      </div>
    );
  return (
    <div className="storefront" style={theme(config)}>
      <a className="skip" href="#main">
        Aller au contenu
      </a>
      <Header config={config} />
      <main id="main" key={path}>
        {page}
      </main>
      <Footer config={config} />
    </div>
  );
}
