'use client';

import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronRight,
  Gift,
  Home,
  Minus,
  PackageCheck,
  Plus,
  MessageSquare,
  Ruler,
  ShoppingBag,
  Shirt,
  Truck,
} from 'lucide-react';
import { emptyFlockDraft, useShop } from '@/commerce/store';
import { savingLabel } from '@/commerce/discount';
import { motion, useReducedMotion } from 'motion/react';
import { euros, type Product } from '@/commerce/data';
import { relatedProducts } from '@/commerce/catalog-query';
import { accessibleLabel } from '@/commerce/accessibility';
import type { StoreConfig } from '@/commerce/config';
import { underNumberFee, type FlockSize } from '@/commerce/flocking';
import { flockOfferFrom, isJersey, jerseyCount } from '@/commerce/flock-offer';
import {
  defaultJerseyVersion,
  hasJerseyVersions,
  jerseyVersions,
  type JerseyVersion,
} from '@/commerce/jersey-versions';
import { Crumb } from './chrome';
import { ProductGrid } from './catalog';
import { ProductGallery } from './product-gallery';
import { ShopDialog } from './overlays';
import { SizeDrawer } from './size-drawer';

const nameFee = 2.5;
const numberFee = 2.5;

const accordions = [
  [
    'Taille & coupe',
    'Version supporter : coupe plus ample et écussons brodés. Version joueur : coupe plus ajustée, tissu plus léger et respirant, écussons thermocollés. Entre deux tailles, prends la plus grande.',
    'Le guide des tailles t’aide à choisir.',
  ],
  [
    'Livraison & retours',
    'La livraison et les retours sont simulés pour la maquette. Les frais sont indiqués dans le panier.',
    'Le suivi reste disponible à tout moment sur la page',
  ],
  [
    'Guide d’entretien',
    'Lave ton maillot à l’envers à 30 °C maximum et laisse-le sécher à l’air libre. Évite le sèche-linge et ne repasse jamais directement sur les flocages.',
    'Suis ces règles simples et ton maillot vieillira aussi bien que ceux des pros.',
  ],
] as const;

function FlockExample({
  name,
  number,
  close,
}: {
  name: string;
  number: string;
  close: () => void;
}) {
  const config = useShop((state) => state.config);
  const shownName = (name.trim() || 'Votre nom').toUpperCase();
  const shownNumber = number.trim() || '10';
  return (
    <>
      <div className="flock-preview">
        <svg
          viewBox="0 0 220 190"
          role="img"
          aria-label={accessibleLabel(config, 'flockPreview') + ' : ' + shownName + ' ' + shownNumber}
        >
          <path
            d="M72 16 L40 32 L8 68 L34 90 L52 74 L52 172 L168 172 L168 74 L186 90 L212 68 L180 32 L148 16 Q110 40 72 16Z"
            fill="#fff"
            stroke="#d5dbe6"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <text
            x="110"
            y="68"
            textAnchor="middle"
            className="flock-name"
            fontSize={shownName.length > 10 ? 12 : 16}
          >
            {shownName}
          </text>
          <text x="110" y="132" textAnchor="middle" className="flock-number">
            {shownNumber}
          </text>
          <g className="flock-mark">
            <circle cx="62" cy="62" r="9" />
            <text x="62" y="66" textAnchor="middle">
              A
            </text>
            <circle cx="62" cy="122" r="9" />
            <text x="62" y="126" textAnchor="middle">
              B
            </text>
          </g>
        </svg>
        <small>Aperçu indicatif de l’emplacement, vu de dos</small>
      </div>
      <ul className="flock-list">
        <li>
          <span className="mk">A</span>
          <b>Nom</b> <span>· dans le dos</span>
          <em>+{euros(nameFee)}</em>
        </li>
        <li>
          <span className="mk">B</span>
          <b>Numéro</b> <span>· dans le dos</span>
          <em>+{euros(numberFee)}</em>
        </li>
      </ul>
      <div className="flock-cards">
        <p className="elsewhere">
          <b>✗ Ailleurs</b>
          Flocage qui craquelle, polices fantaisie.
        </p>
        <p>
          <b>✓ Chez nous</b>
          Thermocollage pro. Tient lavage après lavage.
        </p>
      </div>
      <p className="flock-tip">
        <b>Astuce :</b> lave le maillot à l’envers à 30 °C maximum.
      </p>
      <button type="button" className="button dark" onClick={close}>
        Compris, je continue
      </button>
    </>
  );
}

function Step({
  number,
  title,
  tag,
  children,
}: {
  number: string;
  title: string;
  tag?: string;
  children?: ReactNode;
}) {
  return (
    <div className="step-head">
      <h2>
        <span className="step-num">
          {number}
          <i>.</i>
        </span>
        {title}
      </h2>
      {tag && <span className="step-tag">{tag}</span>}
      {children}
    </div>
  );
}

export function ProductPage({
  product,
  config,
  items,
}: {
  product: Product;
  config: StoreConfig;
  items: Product[];
}) {
  const add = useShop((state) => state.add);
  const {
    withName,
    withNumber,
    nameText,
    numberText,
    withUnderNumber = false,
    underNumberText = '',
  } = useShop((state) => state.flockDrafts[product.id] ?? emptyFlockDraft);
  const saveFlockDraft = useShop((state) => state.saveFlockDraft);
  const cart = useShop((state) => state.cart);
  // Une seule taille de flocage est proposée : la grande.
  const flockSize: FlockSize = 'large';
  const reduceMotion = useReducedMotion();
  const [size, setSize] = useState('');
  const [version, setVersion] = useState<JerseyVersion>(defaultJerseyVersion);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [guide, setGuide] = useState<'advisor' | 'table' | null>(null);
  const [sizeAlert, setSizeAlert] = useState(0);
  const sizes = useRef<HTMLDivElement>(null);
  const [example, setExample] = useState(false);
  const [flockToken, setFlockToken] = useState(0);
  // Les maillots Haïti Collector ont déjà leur dos imprimé : ni nom ni numéro.
  const personalization =
    config.features.personalization && product.collection !== 'Haïti Collector';
  const versions = hasJerseyVersions(product.category);
  const versionLabel =
    jerseyVersions.find((item) => item.id === version)?.label ?? '';
  const hasFlocking = personalization && (withName || withNumber);
  const includesUnderNumber = personalization && withNumber && withUnderNumber;
  const extras =
    (personalization && withName ? nameFee : 0) +
    (personalization && withNumber ? numberFee : 0) +
    (includesUnderNumber ? underNumberFee : 0);
  // Flocage offert dès 3 maillots dans le panier, cet article compris.
  const jerseysAfter =
    jerseyCount(cart) + (isJersey(product.id) ? qty : 0);
  const flockFree =
    config.features.flockOffer &&
    isJersey(product.id) &&
    jerseysAfter >= flockOfferFrom;
  const charged = flockFree ? 0 : extras;
  const [whole, cents] = product.price.toFixed(2).split('.');
  const saving =
    config.features.promotions && config.features.strikePrice && product.previousPrice
      ? product.previousPrice - product.price
      : 0;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!size) {
      setSizeAlert((count) => count + 1);
      requestAnimationFrame(() => {
        const first = sizes.current?.querySelector('input');
        first?.focus({ preventScroll: true });
        sizes.current?.scrollIntoView({
          block: 'center',
          behavior: reduceMotion ? 'auto' : 'smooth',
        });
      });
      return;
    }
    const data = new FormData(event.currentTarget);
    const mainPrinting = [
      personalization && withName ? data.get('name') : '',
      personalization && withNumber ? data.get('number') : '',
    ]
      .join(' ')
      .trim()
      .toUpperCase();
    const below = includesUnderNumber ? underNumberText.trim().toUpperCase() : '';
    const custom = [
      mainPrinting,
      below ? 'sous le numéro : ' + below : '',
    ]
      .filter(Boolean)
      .join(' · ');
    add({
      key: JSON.stringify(
        versions ? [product.id, size, custom, version] : [product.id, size, custom],
      ),
      product: product.id,
      name: product.name,
      supplier: product.supplier,
      size,
      quantity: qty,
      unitPrice: product.price + extras,
      printing: custom,
      options: [
        versions ? { label: 'Version', value: versionLabel } : null,
        personalization && withName
          ? { label: 'Nom floqué', value: String(data.get('name')).trim().toUpperCase(), fee: nameFee }
          : null,
        personalization && withNumber
          ? { label: 'Numéro floqué', value: String(data.get('number')).trim(), fee: numberFee }
          : null,
        includesUnderNumber
          ? { label: 'Texte sous le numéro', value: below, fee: underNumberFee }
          : null,
      ].filter((option) => option !== null),
    });
    setAdded(true);
  }
  return (
    <div className="wrap inner-page product-page">
      <Crumb trail={[['Catalogue', '/catalogue']]}>
        <Link href={'/catalogue?collection=' + encodeURIComponent(product.collection)}>
          {product.collection}
        </Link>
        <ChevronRight size={14} />
        <Link href={'/catalogue?team=' + encodeURIComponent(product.team)}>
          {product.team}
        </Link>
        <ChevronRight size={14} />
        <span aria-current="page">{product.name}</span>
      </Crumb>
      <div className="product-detail">
        <ProductGallery
          product={product}
          config={config}
          favorites={config.features.favorites}
          flock={
            hasFlocking
              ? {
                  token: flockToken,
                  name: withName ? nameText.trim().toUpperCase() || 'VOTRE NOM' : '',
                  number: withNumber ? numberText.trim() || '10' : '',
                  namePlaceholder: !nameText.trim(),
                  numberPlaceholder: !numberText.trim(),
                  size: flockSize,
                  below: includesUnderNumber
                    ? underNumberText.trim().toUpperCase() || 'ALLEZ LES BLEUS'
                    : '',
                  belowPlaceholder: !underNumberText.trim(),
                }
              : null
          }
        />
        <div className="product-description">
          <h1>{product.name}</h1>
          <p className="eyebrow product-kicker">
            {product.team} · {product.league}
          </p>
          <div className="product-price-panel">
            <p className="price">
              <span className="price-main">
                {whole}
                <sup>,{cents} €</sup>
              </span>
              {saving > 0 && product.previousPrice && (
                <del>{euros(product.previousPrice)}</del>
              )}
            </p>
            {saving > 0 ? (
              <span className="price-saving">
                {savingLabel(product.price, product.previousPrice!, product.discountKind)}
              </span>
            ) : (
              product.badge && (
                <span className="price-saving">{product.badge}</span>
              )
            )}
          </div>
          <div className="product-assurance">
            {config.features.tracking && (
              <span>
                <Truck size={16} /> Livraison suivie
              </span>
            )}
            <span>
              <PackageCheck size={16} /> Commande fictive
            </span>
            {personalization && (
              <span>
                <Shirt size={16} /> Flocage en option
              </span>
            )}
          </div>
          <form className="stack product-options" onSubmit={submit}>
            {versions && (
              <>
                <Step number="01" title="Version" />
                <fieldset>
                  <legend className="sr-only">Version du maillot</legend>
                  <div className="versions">
                    {jerseyVersions.map((item) => (
                      <label key={item.id}>
                        <input
                          type="radio"
                          name="version"
                          value={item.id}
                          checked={version === item.id}
                          onChange={() => {
                            setVersion(item.id);
                            setAdded(false);
                          }}
                        />
                        <span>
                          <strong>{item.label}</strong>
                          <small>{item.summary}</small>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </>
            )}
            <Step number={versions ? '02' : '01'} title="Taille">
              {config.features.sizes && (
                <button
                  type="button"
                  className="guide-toggle"
                  aria-haspopup="dialog"
                  onClick={() => setGuide('table')}
                >
                  <Ruler size={15} aria-hidden="true" /> Guide des tailles{' '}
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              )}
            </Step>
            <fieldset>
              <legend className="sr-only">Taille</legend>
              <div
                className={'sizes' + (sizeAlert ? ' invalid' : '')}
                key={sizeAlert}
                ref={sizes}
              >
                {product.sizes.map((value) => (
                  <label key={value}>
                    <input
                      type="radio"
                      name="size"
                      value={value}
                      checked={size === value}
                      aria-describedby={sizeAlert ? 'size-error' : undefined}
                      onChange={() => {
                        setSize(value);
                        setSizeAlert(0);
                        setAdded(false);
                      }}
                    />
                    <span>{value}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            {versions && (
              <p className="fit-hint">
                <b>
                  {jerseyVersions.find((item) => item.id === version)?.effect}.
                </b>{' '}
                {jerseyVersions.find((item) => item.id === version)?.hint}
              </p>
            )}
            {sizeAlert > 0 && (
              <p id="size-error" className="size-error" role="alert">
                Choisissez votre taille pour ajouter ce maillot au panier.
              </p>
            )}
            {config.features.sizes && (
              <button
                type="button"
                className="size-finder"
                aria-haspopup="dialog"
                onClick={() => setGuide('advisor')}
              >
                <MessageSquare size={16} aria-hidden="true" /> Trouver ma taille
                idéale
              </button>
            )}
            {guide && (
              <SizeDrawer
                kids={product.category === 'Kits enfant'}
                version={versions ? version : null}
                onVersion={(value) => {
                  setVersion(value);
                  setAdded(false);
                }}
                initialTab={guide}
                available={product.sizes}
                close={() => setGuide(null)}
                onPick={(value) => {
                  setSize(value);
                  setSizeAlert(0);
                  setAdded(false);
                }}
              />
            )}
            {personalization && (
              <>
                <Step
                  number={versions ? '03' : '02'}
                  title="Floquer le maillot"
                  tag="Optionnel"
                />
                {config.features.flockOffer && (
                <p className={'flock-offer' + (flockFree ? ' on' : '')}>
                  <Gift size={16} aria-hidden="true" />
                  <span>
                    {flockFree ? (
                      <>
                        <b>Flocage offert</b> : {flockOfferFrom} maillots ou plus
                        dans ton panier.
                      </>
                    ) : (
                      <>
                        <b>Flocage offert</b> à partir de {flockOfferFrom} maillots
                        dans ton panier.
                      </>
                    )}
                  </span>
                </p>
                )}
                <label className={'check flock-toggle' + (withName ? ' on' : '')}>
                  <input
                    type="checkbox"
                    checked={withName}
                    onChange={(event) => {
                      saveFlockDraft(product.id, {
                        withName: event.target.checked,
                      });
                      if (event.target.checked) setFlockToken((token) => token + 1);
                      setAdded(false);
                    }}
                  />{' '}
                  <span>Ajouter un nom</span>
                  <b>{flockFree ? 'Offert' : '+' + euros(nameFee)}</b>
                </label>
                {withName && (
                  <div className="flock-card">
                    <label>
                      Nom
                      <input
                        name="name"
                        maxLength={14}
                        placeholder="Ex. MBAPPÉ"
                        value={nameText}
                        required
                        onChange={(event) => {
                          saveFlockDraft(product.id, {
                            nameText: event.target.value,
                          });
                          setAdded(false);
                        }}
                      />
                    </label>
                  </div>
                )}
                <label
                  className={'check flock-toggle' + (withNumber ? ' on' : '')}
                >
                  <input
                    type="checkbox"
                    checked={withNumber}
                    onChange={(event) => {
                      saveFlockDraft(product.id, {
                        withNumber: event.target.checked,
                      });
                      if (event.target.checked) setFlockToken((token) => token + 1);
                      setAdded(false);
                    }}
                  />{' '}
                  <span>Ajouter un numéro</span>
                  <b>{flockFree ? 'Offert' : '+' + euros(numberFee)}</b>
                </label>
                {withNumber && (
                  <div className="flock-card">
                    <label>
                      Numéro
                      <input
                        name="number"
                        inputMode="numeric"
                        pattern="[0-9]{1,2}"
                        placeholder="Ex. 10"
                        value={numberText}
                        required
                        onChange={(event) => {
                          saveFlockDraft(product.id, {
                            numberText: event.target.value,
                          });
                          setAdded(false);
                        }}
                      />
                    </label>
                  </div>
                )}
                {withNumber && (
                  <>
                    <label
                      className={'check flock-toggle' + (withUnderNumber ? ' on' : '')}
                    >
                      <input
                        type="checkbox"
                        checked={withUnderNumber}
                        onChange={(event) => {
                          saveFlockDraft(product.id, {
                            withUnderNumber: event.target.checked,
                          });
                          if (event.target.checked)
                            setFlockToken((token) => token + 1);
                          setAdded(false);
                        }}
                      />
                      <span>Ajouter un texte sous le numéro</span>
                      <b>{flockFree ? 'Offert' : '+' + euros(underNumberFee)}</b>
                    </label>
                    {withUnderNumber && (
                      <div className="flock-card">
                        <label>
                          Texte sous le numéro
                          <input
                            maxLength={20}
                            pattern={'.*\\S.*'}
                            placeholder="Ex. ALLEZ LES BLEUS"
                            value={underNumberText}
                            required
                            onChange={(event) => {
                              saveFlockDraft(product.id, {
                                underNumberText: event.target.value,
                              });
                              setAdded(false);
                            }}
                          />
                        </label>
                      </div>
                    )}
                  </>
                )}
                <button
                  type="button"
                  className="example-link"
                  aria-haspopup="dialog"
                  onClick={() => setExample(true)}
                >
                  Voir un exemple <ArrowRight size={15} aria-hidden="true" />
                </button>
              </>
            )}
            <div className="buy-row">
              <Quantity
                value={qty}
                setValue={(value) => {
                  setQty(Math.max(1, value));
                  setAdded(false);
                }}
              />
              <button
                className="button dark buy-cta"
                data-ready={!!size && !product.soldOut}
                disabled={product.soldOut}
              >
                {product.soldOut ? (
                  'En rupture de stock'
                ) : size ? (
                  <>
                    <ShoppingBag size={18} /> Ajouter au panier ·{' '}
                    {euros((product.price + charged) * qty)}
                  </>
                ) : (
                  'Choisissez une taille'
                )}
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
          <div className="delivery-card">
            <p className="eyebrow">Livraison suivie</p>
            <p className="delivery-title">Suivi de ta commande en ligne</p>
            <ol className="delivery-steps">
              <li>
                <span className="delivery-dot">
                  <ShoppingBag size={13} aria-hidden="true" />
                </span>
                <small>Commande</small>
                <strong>Aujourd’hui</strong>
              </li>
              <li>
                <span className="delivery-dot">
                  <PackageCheck size={13} aria-hidden="true" />
                </span>
                <small>Expédition</small>
                <strong>Simulée</strong>
              </li>
              <li>
                <span className="delivery-dot">
                  <Home size={13} aria-hidden="true" />
                </span>
                <small>Chez toi</small>
                <strong>Suivi en ligne</strong>
              </li>
            </ol>
          </div>
          <div className="product-accordions">
            {accordions.map(([title, text, tagline], index) => (
              <details key={title}>
                <summary>
                  <span className="acc-num">0{index + 1}</span> {title}
                  <span className="acc-toggle" aria-hidden="true">
                    <Plus size={13} className="plus" />
                    <Minus size={13} className="minus" />
                  </span>
                </summary>
                <p>{text}</p>
                <p className="acc-tagline">
                  {tagline}
                  {index === 1 && (
                    <>
                      {' '}
                      <Link href="/suivi">Suivi de commande</Link>
                    </>
                  )}
                </p>
              </details>
            ))}
          </div>
          {example && (
            <ShopDialog
              id="flocage-example"
              kicker="Flocage"
              title="Le flocage chez nous"
              mode="drawer"
              close={() => setExample(false)}
            >
              <FlockExample
                name={nameText}
                number={numberText}
                close={() => setExample(false)}
              />
            </ShopDialog>
          )}
        </div>
      </div>
      <section className="home-section similar-products">
        <div className="section-title">
          <h2>Ces articles devraient te plaire</h2>
          <Link
            className="text-link"
            href={
              '/catalogue?collection=' + encodeURIComponent(product.collection)
            }
          >
            Tout voir <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        <ProductGrid
          items={config.relatedProductIds
            ? config.relatedProductIds.flatMap((id) =>
                items.find((item) => item.id === id && id !== product.id) ?? [],
              ).slice(0, config.relatedProductCount)
            : relatedProducts(product, items, config.relatedProductCount)}
          config={config}
        />
      </section>
    </div>
  );
}

export function Quantity({
  value,
  setValue,
}: {
  value: number;
  setValue: (value: number) => void;
}) {
  const config = useShop((state) => state.config);
  return (
    <div className="qty">
      <button
        type="button"
        className="icon"
        aria-label={accessibleLabel(config, 'quantityMinus')}
        onClick={() => setValue(value - 1)}
      >
        <Minus size={16} />
      </button>
      <output aria-label={accessibleLabel(config, 'quantityValue')}>{value}</output>
      <button
        type="button"
        className="icon"
        aria-label={accessibleLabel(config, 'quantityPlus')}
        onClick={() => setValue(value + 1)}
      >
        <Plus size={16} />
      </button>
    </div>
  );
}
