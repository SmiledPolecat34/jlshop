'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Product } from '@/commerce/data';
import type { StoreConfig } from '@/commerce/config';
import { theme } from '../shared';
import { Home } from '../storefront/home';
import { Footer, Header } from '../storefront/chrome';
import { accessibleLabel } from '@/commerce/accessibility';

export function StorePreview({
  config,
  items,
}: {
  config: StoreConfig;
  items: Product[];
}) {
  const [device, setDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [frameDocument, setFrameDocument] = useState<Document | null>(null);
  const [scale, setScale] = useState(1);
  const container = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const dimensions = device === 'desktop'
    ? { width: 1100, height: 700 }
    : device === 'tablet'
      ? orientation === 'portrait'
        ? { width: 768, height: 1024 }
        : { width: 1024, height: 768 }
      : orientation === 'portrait'
        ? { width: 390, height: 844 }
        : { width: 844, height: 390 };
  const { width, height } = dimensions;

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const resize = () => setScale(Math.min(1, element.clientWidth / width));
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();
    return () => observer.disconnect();
  }, [width]);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const initialize = () => {
      const doc = element.contentDocument;
      // Le document de l'iframe peut exister sans <head> tant qu'il charge.
      if (!doc?.head?.querySelector('meta[name="viewport"]')) return;
      if (!doc.head.querySelector('[data-preview-styles]')) {
        const marker = doc.createElement('meta');
        marker.dataset.previewStyles = 'true';
        doc.head.appendChild(marker);
        document.head.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => {
          doc.head.appendChild(node.cloneNode(true));
        });
        const previewStyle = doc.createElement('style');
        previewStyle.textContent = 'html, body { overflow-x: clip; }';
        doc.head.appendChild(previewStyle);
      }
      setFrameDocument(doc);
    };
    element.addEventListener('load', initialize);
    initialize();
    return () => element.removeEventListener('load', initialize);
  }, []);

  const safeConfig =
    /^(\/(?!\/)|https?:\/\/|data:image\/)/i.test(config.logo)
      ? config
      : { ...config, logo: '/images/logo.jpeg' };

  return (
    <aside className="panel stack store-preview">
      <div className="store-preview-heading">
        <div>
          <h2>Aperçu de la boutique</h2>
          <p>Les modifications apparaissent en direct.</p>
        </div>
        <div className="preview-switch" role="group" aria-label={accessibleLabel(config, 'previewDevice')}>
          <button type="button" aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')}>Ordinateur</button>
          <button type="button" aria-pressed={device === 'tablet'} onClick={() => setDevice('tablet')}>Tablette</button>
          <button type="button" aria-pressed={device === 'mobile'} onClick={() => setDevice('mobile')}>Mobile</button>
        </div>
      </div>
      {device !== 'desktop' && (
        <div className="preview-orientation" role="group" aria-label={accessibleLabel(config, 'previewOrientation')}>
          <button type="button" aria-pressed={orientation === 'portrait'} onClick={() => setOrientation('portrait')}>Portrait</button>
          <button type="button" aria-pressed={orientation === 'landscape'} onClick={() => setOrientation('landscape')}>Paysage</button>
        </div>
      )}
      <div className={'preview-device preview-device-' + device + ' is-' + orientation} ref={container}>
        <div className="preview-browser-bar" aria-hidden="true">
          <i /><i /><i /><span>jlshop.fr</span>
        </div>
        <div className="preview-frame-window" style={{ height: height * scale }}>
          <iframe
            ref={frame}
            title={device === 'desktop' ? 'Aperçu ordinateur' : device === 'tablet' ? 'Aperçu tablette' : 'Aperçu mobile'}
            srcDoc="<!doctype html><html lang='fr'><head><meta name='viewport' content='width=device-width, initial-scale=1'></head><body></body></html>"
            style={{ width, height, zoom: scale }}
          />
        </div>
      </div>
      {frameDocument && createPortal(
        <div
          className="storefront"
          style={theme(config)}
          onClickCapture={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
          onSubmitCapture={(event) => event.preventDefault()}
        >
          <Header
            config={safeConfig}
            path=""
            items={items}
            previewWindow={frameDocument.defaultView ?? undefined}
          />
          <main>
            <Home config={config} items={items} />
            {config.pageLinks[''] && (
              <div className="wrap page-custom-link">
                <span className="button outline">{config.pageLinks[''].label}</span>
              </div>
            )}
          </main>
          <Footer config={safeConfig} />
        </div>,
        frameDocument.body,
      )}
    </aside>
  );
}
