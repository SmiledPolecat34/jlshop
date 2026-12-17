'use client';

import { type MouseEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { useNavigation } from './navigation';
import { playHeroTransition } from './hero-transition';
import {
  ArrowDown,
  ArrowUpRight,
  ChevronRight,
  CircleHelp,
  Plus,
  Shirt,
  Truck,
} from 'lucide-react';
import type { Product } from '@/commerce/data';
import {
  collectionCards,
  faqs,
  flockFaq,
  productSelections,
  reviews,
} from '@/commerce/store-content';
import type { Section, StoreConfig } from '@/commerce/config';
import { sectionAriaLabel } from '@/commerce/section-label';
import { accessibleLabel } from '@/commerce/accessibility';
import { ProductImage } from '../shared';
import { ProductGrid } from './catalog';
import { ReviewScroller } from './review-scroller';

function Hero({
  section,
  product,
  secondProduct,
  editorial,
  collections,
  config,
}: {
  section: Section;
  product: Product;
  secondProduct?: Product;
  editorial: StoreConfig['editorial'];
  collections: boolean;
  config: StoreConfig;
}) {
  const navigation = useNavigation();
  const second = secondProduct;
  function open(event: MouseEvent<HTMLAnchorElement>, side: 'a' | 'b') {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    const visual = event.currentTarget.closest<HTMLElement>('.hero-visual');
    if (!visual) return;
    event.preventDefault();
    const target = new URL(event.currentTarget.href).pathname;
    navigation.prefetch(target);
    playHeroTransition(visual, side, () => navigation.push(target), target);
  }
  const pick = (item: Product, side: 'a' | 'b', label: string) => (
    <Link
      href={'/produit/' + item.id}
      className={'hero-pick hero-pick-' + side}
      aria-label={accessibleLabel(config, 'featuredProduct') + ' ' + item.name}
      onClick={(event) => open(event, side)}
    >
      <span className="hero-caption">
        <span>
          <small>{label}</small>
          {item.name}
        </span>
        <ArrowUpRight size={20} />
      </span>
    </Link>
  );
  return (
    <section className={'hero hero-' + section.variant}>
      <div className="hero-copy">
        <p className="eyebrow hero-label">
          <span /> {editorial.kicker}
        </p>
        <h1>
          {section.title.split('\n').map((line, index) => (
            <span key={index}>{line}</span>
          ))}
        </h1>
        <p className="hero-description">{section.subtitle}</p>
        <div className="hero-actions">
          <Link href={section.href || '/catalogue'} className="button accent">
            Découvrir les maillots
          </Link>
          {collections && (
            <Link href="#collections" className="hero-secondary">
              <ArrowDown size={16} /> Les collections
            </Link>
          )}
        </div>
      </div>
      <div className={'hero-visual' + (second ? ' has-two' : '')}>
        <span className="pitch pitch-outer" />
        <span className="pitch pitch-inner" />
        <span className="hero-visual-text" aria-hidden="true">
          {editorial.backdrop}
        </span>
        <div className="hero-shirt">
          <ProductImage product={product} priority />
        </div>
        {second && (
          <div className="hero-shirt-secondary" aria-hidden="true">
            <ProductImage product={second} priority />
          </div>
        )}
        {pick(product, 'a', 'À LA UNE')}
        {second && pick(second, 'b', 'SÉLECTION')}
      </div>
    </section>
  );
}

export function Home({
  config,
  items,
}: {
  config: StoreConfig;
  items: Product[];
}) {
  const featured =
    items.find((item) => item.id === config.editorial.mainProduct) ?? items[0];
  const secondary = items.find(
    (item) =>
      item.id === config.editorial.secondProduct && item.id !== featured?.id,
  );
  const selection = (ids: string[]) =>
    ids.flatMap((id) => items.find((item) => item.id === id) ?? []);
  const averageReview = reviews.length
    ? reviews.reduce((sum, review) => sum + review[3], 0) / reviews.length
    : 0;
  const reviewLabel = averageReview.toLocaleString('fr-FR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const sections: Record<Section['type'], (section: Section) => ReactNode> = {
    hero: (section) =>
      featured && (
        <Hero
          config={config}
          section={section}
          product={featured}
          secondProduct={secondary}
          editorial={config.editorial}
          collections={config.sections.some(
            (item) => item.type === 'collections' && item.enabled,
          )}
        />
      ),
    collections: (section) => (
      <section id="collections" className="home-section">
        <SectionTitle section={section} href={section.href} />
        <div className="collection-grid">
          {collectionCards.map((card) => {
            const product =
              items.find((item) => item.id === card.productId) ??
              items.find((item) => item.collection === card.title);
            return (
              <Link
                key={card.title}
                href={'/catalogue?collection=' + encodeURIComponent(card.title)}
                className={'collection-card ' + card.style}
              >
                <div className="collection-image" aria-hidden="true">
                  {product && <ProductImage product={product} />}
                </div>
                <div className="collection-copy">
                  <small>{card.detail}</small>
                  <strong>{card.title}</strong>
                </div>
                <span className="collection-icon">
                  <ArrowUpRight size={17} />
                </span>
              </Link>
            );
          })}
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
        <SectionTitle section={section} href={section.href || '/catalogue'} />
        <ProductGrid
          items={selection(section.productIds ?? productSelections.bestsellers)}
          config={config}
          eager
        />
      </section>
    ),
    new: (section) => (
      <section className="home-section">
        <SectionTitle section={section} href={section.href || '/catalogue?tri=nouveau'} />
        <ProductGrid items={selection(section.productIds ?? productSelections.new)} config={config} />
      </section>
    ),
    benefits: (section) => (
      <section className="benefits">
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
        {section.href && (
          <Link className="button outline" href={section.href}>En savoir plus</Link>
        )}
      </section>
    ),
    reviews: (section) =>
      config.features.reviews && (
        <section className="home-section">
          <SectionTitle section={section} href={section.href} />
          <div className="review-summary">
            <strong>{reviewLabel}</strong>
            <span className="review-stars" role="img" aria-label={reviewLabel + ' sur 5'}>
              {'★'.repeat(Math.round(averageReview))}{'☆'.repeat(5 - Math.round(averageReview))}
            </span>
            <small>{reviews.length} avis fictifs · démonstration</small>
          </div>
          <ReviewScroller config={config}>
            {reviews.map(([name, copy, tag, rating]) => (
              <article key={name} className="review-card">
                <span className="review-quote" aria-hidden="true">
                  “
                </span>
                <span className="review-stars" role="img" aria-label={rating + ' étoiles'}>
                  {'★'.repeat(rating)}{'☆'.repeat(5 - rating)}
                </span>
                <p>{copy}</p>
                <footer>
                  <span className="review-avatar" aria-hidden="true">
                    {name.slice(0, 1)}
                  </span>
                  <span>
                    <strong>{name}</strong>
                    <small>{tag}</small>
                  </span>
                  <em>Avis fictif</em>
                </footer>
              </article>
            ))}
          </ReviewScroller>
        </section>
      ),
    faq: (section) => (
      <section className="home-section faq" id="questions">
        <SectionTitle section={section} href={section.href} />
        {faqs
          .filter(([question]) => config.features.flockOffer || question !== flockFaq)
          .map(([question, answer]) => (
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
          <div key={section.id} data-variant={section.variant} role="region" aria-label={sectionAriaLabel(section)}>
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
