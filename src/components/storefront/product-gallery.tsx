'use client';

import Link from 'next/link';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { Product } from '@/commerce/data';
import type { FlockSize } from '@/commerce/flocking';
import type { StoreConfig } from '@/commerce/config';
import { accessibleLabel } from '@/commerce/accessibility';
import { backPhotoIndex, backPrinting } from '@/commerce/back-printing';
import { ProductImage, resized } from '../shared';
import { FavoriteButton } from './catalog';
import { FlockOverlay } from './flock-preview';

/** Aperçu du flocage : le jeton change quand le client coche une option. */
export type FlockPreview = {
  token: number;
  name: string;
  number: string;
  size: FlockSize;
  below: string;
  namePlaceholder: boolean;
  numberPlaceholder: boolean;
  belowPlaceholder: boolean;
};

const center = { x: 50, y: 50 };
const clamp = (value: number) => Math.min(100, Math.max(0, value));
const zoomScale = 1.55;
const directions = new Map([
  ['ArrowLeft', [-12, 0]],
  ['ArrowRight', [12, 0]],
  ['ArrowUp', [0, -12]],
  ['ArrowDown', [0, 12]],
]);

export function ProductGallery({
  product,
  favorites,
  config,
  flock = null,
}: {
  product: Product;
  favorites: boolean;
  config: StoreConfig;
  flock?: FlockPreview | null;
}) {
  const [selected, setSelected] = useState(0);
  const [preview, setPreview] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [pan, setPan] = useState(center);
  const viewport = useRef<HTMLDivElement>(null);
  const zoomButton = useRef<HTMLButtonElement>(null);
  const touch = useRef<{ id: number; x: number; y: number } | null>(null);
  const photos = product.gallery?.length
    ? product.gallery
    : product.image
      ? [product.image]
      : [];
  const visible = preview ?? selected;
  const back = backPhotoIndex(photos);
  const [seenToken, setSeenToken] = useState<number | null>(null);
  if (flock && flock.token !== seenToken) {
    setSeenToken(flock.token);
    if (back >= 0) {
      setSelected(back);
      setPreview(null);
      setZoomed(false);
      setPan(center);
    }
  }
  const place = backPrinting(photos[visible] ?? '');
  const flockShown = !!flock && !!place;

  function showPhoto(target: number) {
    setSelected((target + photos.length) % photos.length);
    setPreview(null);
    setZoomed(false);
    setPan(center);
  }

  function movePointer(event: PointerEvent<HTMLDivElement>) {
    if (!zoomed) return;
    const { left, top, width, height } =
      event.currentTarget.getBoundingClientRect();
    if (event.pointerType === 'mouse') {
      setPan({
        x: clamp(((event.clientX - left) / width) * 100),
        y: clamp(((event.clientY - top) / height) * 100),
      });
      return;
    }

    const start = touch.current;
    if (start?.id !== event.pointerId) return;
    const deltaX = ((start.x - event.clientX) / (width * (zoomScale - 1))) * 100;
    const deltaY = ((start.y - event.clientY) / (height * (zoomScale - 1))) * 100;
    touch.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    setPan(({ x, y }) => ({ x: clamp(x + deltaX), y: clamp(y + deltaY) }));
  }

  function moveWithKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (!zoomed) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setZoomed(false);
      setPan(center);
      zoomButton.current?.focus({ preventScroll: true });
      return;
    }

    const change = directions.get(event.key);
    if (!change) return;
    event.preventDefault();
    setPan(({ x, y }) => ({ x: clamp(x + change[0]), y: clamp(y + change[1]) }));
  }

  return (
    <div className="product-gallery">
      <div className={'detail-image' + (zoomed ? ' zoomed' : '')}>
        <div
          ref={viewport}
          className="gallery-viewport"
          role={zoomed ? 'group' : undefined}
          aria-label={
            zoomed ? accessibleLabel(config, 'galleryMove') : undefined
          }
          tabIndex={zoomed ? 0 : undefined}
          onKeyDown={moveWithKeys}
          onPointerMove={movePointer}
          onPointerDown={(event) => {
            if (!zoomed || event.pointerType === 'mouse' || !event.isPrimary)
              return;
            event.currentTarget.setPointerCapture(event.pointerId);
            touch.current = {
              id: event.pointerId,
              x: event.clientX,
              y: event.clientY,
            };
          }}
          onLostPointerCapture={(event) => {
            if (touch.current?.id === event.pointerId) touch.current = null;
          }}
        >
          <div
            className="gallery-photo"
            style={
              zoomed
                ? {
                    transform: `scale(${zoomScale})`,
                    transformOrigin: `${pan.x}% ${pan.y}%`,
                  }
                : undefined
            }
          >
            <ProductImage
              product={{ ...product, image: photos[visible] ?? product.image }}
              priority
              original
            />
            {flock && flockShown && (
              <FlockOverlay
                src={photos[visible]}
                name={flock.name}
                number={flock.number}
                size={flock.size}
                below={flock.below}
                namePlaceholder={flock.namePlaceholder}
                numberPlaceholder={flock.numberPlaceholder}
                belowPlaceholder={flock.belowPlaceholder}
              />
            )}
          </div>
        </div>
        {favorites && <FavoriteButton product={product} />}
        {photos.length > 0 && (
          <>
            <span className="gallery-count" aria-hidden="true">
              {visible + 1} / {photos.length}
            </span>
            {photos.length > 1 && (
              <>
                <button
                  className="icon gallery-arrow prev"
                  type="button"
                  aria-label={accessibleLabel(config, 'previousPhoto')}
                  onClick={() => showPhoto(selected - 1)}
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  className="icon gallery-arrow next"
                  type="button"
                  aria-label={accessibleLabel(config, 'nextPhoto')}
                  onClick={() => showPhoto(selected + 1)}
                >
                  <ChevronRight size={18} />
                </button>
              </>
            )}
            <button
              ref={zoomButton}
              className="icon gallery-zoom"
              type="button"
              aria-label={
                accessibleLabel(config, zoomed ? 'zoomOut' : 'zoomIn')
              }
              aria-pressed={zoomed}
              onClick={(event) => {
                setZoomed(!zoomed);
                setPan(center);
                if (!zoomed && event.detail === 0) {
                  requestAnimationFrame(() =>
                    viewport.current?.focus({ preventScroll: true }),
                  );
                }
              }}
            >
              {zoomed ? <ZoomOut size={20} /> : <ZoomIn size={20} />}
            </button>
          </>
        )}
      </div>
      {photos.length > 1 && (
        <div className="gallery-controls" onPointerLeave={() => setPreview(null)}>
          {photos.map((photo, number) => (
            <button
              key={photo}
              type="button"
              className="gallery-thumb"
              aria-label={accessibleLabel(config, 'galleryPhoto') + ' ' + (number + 1)}
              aria-pressed={selected === number}
              data-preview={preview === number}
              onClick={() => showPhoto(number)}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse') setPreview(number);
              }}
            >
              <span
                aria-hidden="true"
                style={{ backgroundImage: `url(${resized(photo, 256)})` }}
              />
            </button>
          ))}
        </div>
      )}
      {flockShown && (
        <p className="photo-note">
          Aperçu indicatif du flocage sur la photo du dos.
          {place.hasWordmark &&
            flock.name &&
            ' L’inscription déjà présente masque le nom ; il sera bien floqué.'}
        </p>
      )}
      {flock && back < 0 && (
        <p className="photo-note">
          Pas d’aperçu du flocage sur les photos de ce modèle ; il sera bien
          ajouté à ta commande.
        </p>
      )}
      {product.imageIllustrative && (
        <p className="photo-note">
          Photo d’illustration. Le modèle ou la saison photographiés peuvent
          différer.{' '}
          {product.imageSourceId && (
            <Link href={'/credits-photos#photo-' + product.imageSourceId}>
              Crédit photo
            </Link>
          )}
        </p>
      )}
    </div>
  );
}
