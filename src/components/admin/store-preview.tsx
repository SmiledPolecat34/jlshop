'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Product } from '@/commerce/data';
import type { StoreConfig } from '@/commerce/config';
import { theme } from '../shared';
import { Home } from '../storefront/home';
import { Footer, Header } from '../storefront/chrome';
import { Assistant } from '../storefront/assistant';
import { accessibleLabel } from '@/commerce/accessibility';
import { scanContrast } from './contrast-scan';
import { useScheme } from '../theme-toggle';

export function StorePreview({
  config,
  items,
  onIssues,
}: {
  config: StoreConfig;
  items: Product[];
  /** Nombre de textes non conformes repérés dans l'aperçu. */
  onIssues?: (count: number) => void;
}) {
  const [device, setDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [frameDocument, setFrameDocument] = useState<Document | null>(null);
  const [available, setAvailable] = useState(0);
  const [showIssues, setShowIssues] = useState(true);
  const [issues, setIssues] = useState(0);
  const [cursor, setCursor] = useState(0);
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
  const { width: baseWidth, height: baseHeight } = dimensions;
  // Sur ordinateur, l'aperçu épouse la largeur disponible : en dézoomant la
  // page, le cadre s'élargit au lieu de laisser une zone vide à droite.
  const width = device === 'desktop' ? Math.max(baseWidth, available) : baseWidth;
  const height =
    device === 'desktop'
      ? Math.round((width * baseHeight) / baseWidth)
      : baseHeight;
  const scale = available ? Math.min(1, available / width) : 1;

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const resize = () => setAvailable(Math.floor(element.clientWidth));
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();
    return () => observer.disconnect();
  }, []);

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
        previewStyle.textContent =
          'html, body { overflow-x: clip; } html[data-show-issues] [data-a11y-contrast] { outline: 2px solid #e5303a !important; outline-offset: 2px; border-radius: 3px; } html[data-show-issues] [data-a11y-focus] { animation: a11y-pulse 0.9s ease 3; } @keyframes a11y-pulse { 0%, 100% { box-shadow: 0 0 0 0 rgb(229 48 58 / 0.7); } 50% { box-shadow: 0 0 0 10px rgb(229 48 58 / 0); } }';
        doc.head.appendChild(previewStyle);
      }
      setFrameDocument(doc);
    };
    element.addEventListener('load', initialize);
    initialize();
    return () => element.removeEventListener('load', initialize);
  }, []);

  // Contrastes réels de l'aperçu : on repère les textes illisibles et on les
  // entoure en rouge. Le contrôle est refait à chaque modification de l'aperçu.
  useEffect(() => {
    if (!frameDocument?.body) return;
    const doc = frameDocument;
    let timer = 0;
    const run = () => {
      const found = scanContrast(doc);
      setIssues(found);
      onIssues?.(found);
    };
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(run, 250);
    };
    const observer = new MutationObserver(schedule);
    observer.observe(doc.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['style', 'class'],
    });
    doc.defaultView?.addEventListener('resize', schedule);
    schedule();
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      doc.defaultView?.removeEventListener('resize', schedule);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frameDocument, device, orientation]);
  const scheme = useScheme(config);
  useEffect(() => {
    const root = frameDocument?.documentElement;
    if (!root) return;
    if (scheme === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
  }, [frameDocument, scheme]);
  useEffect(() => {
    const root = frameDocument?.documentElement;
    if (!root) return;
    if (showIssues) root.setAttribute('data-show-issues', '');
    else root.removeAttribute('data-show-issues');
  }, [frameDocument, showIssues]);

  // Clic sur le compteur : l'aperçu défile jusqu'au prochain texte non conforme
  // (un clic de plus passe au suivant) et le fait pulser.
  function focusIssue() {
    const doc = frameDocument;
    const view = doc?.defaultView;
    if (!doc || !view) return;
    setShowIssues(true);
    const marked = [...doc.querySelectorAll<HTMLElement>('[data-a11y-contrast]')];
    if (!marked.length) return;
    const index = cursor % marked.length;
    const target = marked[index];
    setCursor(index + 1);
    doc
      .querySelectorAll('[data-a11y-focus]')
      .forEach((element) => element.removeAttribute('data-a11y-focus'));
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const top =
      target.getBoundingClientRect().top + view.scrollY - view.innerHeight / 2;
    view.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'instant' });
    container.current?.scrollIntoView({
      block: 'nearest',
      behavior: smooth ? 'smooth' : 'instant',
    });
    target.setAttribute('data-a11y-focus', '');
    window.setTimeout(() => target.removeAttribute('data-a11y-focus'), 3000);
  }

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
      <div className="preview-issues">
        <label className="check">
          <input
            type="checkbox"
            checked={showIssues}
            onChange={(event) => setShowIssues(event.target.checked)}
          />
          Entourer en rouge les textes non conformes
        </label>
        {issues ? (
          <button
            type="button"
            className="preview-issue-count is-fail"
            onClick={focusIssue}
            aria-label={
              issues +
              ' texte' + (issues > 1 ? 's' : '') + ' non conforme' + (issues > 1 ? 's' : '') +
              '. Aller au suivant dans l’aperçu.'
            }
          >
            {issues + ' texte' + (issues > 1 ? 's' : '') + ' non conforme' + (issues > 1 ? 's' : '')}
            <span aria-hidden="true"> · voir ({(cursor % issues) + 1}/{issues})</span>
          </button>
        ) : (
          <span role="status" className="preview-issue-count is-ok">
            Aucun problème de contraste
          </span>
        )}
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
      {/* L'assistant reste utilisable dans l'aperçu : seuls les liens sont
          neutralisés, pour ne pas faire naviguer l'administration. */}
      {frameDocument && config.assistantEnabled && createPortal(
        <div
          className="storefront assistant-preview"
          style={theme(config)}
          onClickCapture={(event) => {
            if ((event.target as Element).closest('a')) {
              event.preventDefault();
              event.stopPropagation();
            }
          }}
        >
          <Assistant config={config} items={items} />
        </div>,
        frameDocument.body,
      )}
    </aside>
  );
}
