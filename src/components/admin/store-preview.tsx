'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Maximize2, X } from 'lucide-react';
import type { Product } from '@/commerce/data';
import { defaultLogoDark, defaultLogoLight, type StoreConfig } from '@/commerce/config';
import { theme } from '../shared';
import { StorePage } from '../storefront/page';
import {
  NavigationContext,
  parseShopLink,
  type ShopNavigation,
} from '../storefront/navigation';
import { Footer, Header } from '../storefront/chrome';
import { Assistant } from '../storefront/assistant';
import { accessibleLabel } from '@/commerce/accessibility';
import {
  collectBothSchemes,
  failing,
  scanContrast,
  type ContrastPair,
} from './contrast-scan';
import { SchemeOverride, applyScheme } from '../theme-toggle';
import { attachDragScroll } from '../drag-scroll';
import type { Scheme } from '@/commerce/color-scheme';

export function StorePreview({
  config,
  items,
  onIssues,
  onMeasure,
  expanded = false,
  initialDevice = 'desktop',
  initialOrientation = 'portrait',
  onClose,
  actions,
  scheme: shownScheme,
  onScheme,
}: {
  config: StoreConfig;
  /** Thème affiché, quand la page qui contient l'aperçu le pilote. */
  scheme?: Scheme;
  onScheme?: (scheme: Scheme) => void;
  items: Product[];
  /** Textes non conformes repérés dans l'aperçu, pour le thème clair et le thème sombre. */
  onIssues?: (counts: { light: number; dark: number }) => void;
  /** Reçoit la fonction qui mesure toutes les paires texte / fond des deux thèmes. */
  onMeasure?: (
    measure:
      | (() => Promise<{ light: ContrastPair[]; dark: ContrastPair[] }>)
      | null,
  ) => void;
  expanded?: boolean;
  initialDevice?: 'desktop' | 'tablet' | 'mobile';
  initialOrientation?: 'portrait' | 'landscape';
  onClose?: () => void;
  actions?: ReactNode;
}) {
  const [device, setDevice] = useState(initialDevice);
  const [orientation, setOrientation] = useState(initialOrientation);
  const [zoomOpen, setZoomOpen] = useState(false);
  const zoomDialog = useRef<HTMLDialogElement>(null);
  const zoomButton = useRef<HTMLButtonElement>(null);
  const [frameDocument, setFrameDocument] = useState<Document | null>(null);
  const [available, setAvailable] = useState({ width: 0, height: 0 });
  const [showIssues, setShowIssues] = useState(true);
  const [issues, setIssues] = useState(0);
  const [cursor, setCursor] = useState(0);
  const container = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  // Navigation propre à l'aperçu : la boutique y est cliquable sans jamais
  // quitter l'administration. `trail` garde les pages visitées pour revenir.
  const [trail, setTrail] = useState([{ path: '', search: '' }]);
  const here = trail[trail.length - 1];
  const go = useCallback((path: string, search = '') => {
    setTrail((steps) => {
      const last = steps[steps.length - 1];
      if (last.path === path && last.search === search) return steps;
      return [...steps, { path, search }];
    });
  }, []);
  const trailRef = useRef(trail);
  useEffect(() => {
    trailRef.current = trail;
  }, [trail]);
  const goBack = () => setTrail((steps) => (steps.length > 1 ? steps.slice(0, -1) : steps));
  const navigation = useMemo<ShopNavigation>(
    () => ({
      search: new URLSearchParams(here.search),
      push: (href) => {
        const target = parseShopLink(href);
        if (target) go(target.path, target.search);
      },
      replace: (href) => {
        const target = parseShopLink(href);
        if (!target) return;
        setTrail((steps) => [...steps.slice(0, -1), target]);
      },
      prefetch: () => {},
      preview: true,
    }),
    [here, go],
  );

  useEffect(() => {
    if (!zoomOpen) return;
    const dialog = zoomDialog.current;
    if (!dialog) return;
    const trigger = zoomButton.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    return () => {
      document.body.style.overflow = previousOverflow;
      dialog.close();
      trigger?.focus({ preventScroll: true });
    };
  }, [zoomOpen]);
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
  const width = baseWidth;
  const height = baseHeight;
  // Réserver la bordure et la barre du navigateur ; réduire la simulation,
  // sans changer les dimensions réelles du terminal simulé dans l’iframe.
  const border = device === 'desktop' ? 7 : 9;
  const scale = available.width && available.height
    ? Math.max(0.01, Math.min(1,
        (available.width - border * 2) / width,
        (available.height - border * 2 - 28 - 48) / height,
      ))
    : 0.01;

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const resize = () => setAvailable({
      width: element.clientWidth,
      height: element.clientHeight,
    });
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
  // entoure en rouge. Le contrôle est refait à chaque modification de l'aperçu,
  // pour les deux thèmes (clair et sombre).
  const [ownScheme, setOwnScheme] = useState<Scheme>('light');
  const previewScheme = shownScheme ?? ownScheme;
  const setPreviewScheme = onScheme ?? setOwnScheme;
  const scheme = config.darkModeEnabled ? previewScheme : 'light';
  useEffect(() => {
    if (!frameDocument?.body) return;
    const doc = frameDocument;
    let timer = 0;
    // La mesure des deux thèmes pose temporairement des attributs : on écarte
    // les mutations qu'elle provoque pour ne pas se relancer en boucle.
    const measure = () => {
      const both = collectBothSchemes(doc, config, (root, next) =>
        applyScheme(root, config, next),
      );
      observer.takeRecords();
      return both;
    };
    // Attend que l'aperçu cesse de changer (page affichée, images, polices).
    const settle = () =>
      new Promise<void>((resolve) => {
        let timer = 0;
        const finish = () => {
          window.clearTimeout(timer);
          watcher.disconnect();
          resolve();
        };
        const watcher = new MutationObserver(() => {
          window.clearTimeout(timer);
          timer = window.setTimeout(finish, 180);
        });
        watcher.observe(doc.body, { childList: true, subtree: true, attributes: true });
        timer = window.setTimeout(finish, 180);
        window.setTimeout(finish, 2500);
      });
    // Mesure complète : les pages principales de la boutique, une par une,
    // puis retour à la page que l'on regardait.
    const measureAll = async () => {
      const saved = trailRef.current;
      const pages = [
        '',
        'catalogue',
        items[0] ? 'produit/' + items[0].id : 'catalogue',
        'panier',
        'commande',
        'suivi',
        'favoris',
        'compte',
        'contact',
        'chat',
        'guide-des-tailles',
        'livraison-retours',
        'mentions-legales',
        'cgv',
        'rgpd',
        'cookies',
        'credits-photos',
      ];
      const all = { light: [] as ContrastPair[], dark: [] as ContrastPair[] };
      try {
        for (const page of pages) {
          const ready = settle();
          setTrail([{ path: page, search: '' }]);
          await ready;
          const both = measure();
          all.light.push(...both.light);
          all.dark.push(...both.dark);
        }
      } finally {
        const back = settle();
        setTrail(saved);
        await back;
      }
      return all;
    };
    const run = () => {
      const found = scanContrast(doc);
      setIssues(found);
      const both = measure();
      onIssues?.({
        light: both.light.filter(failing).length,
        dark: both.dark.filter(failing).length,
      });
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
    onMeasure?.(measureAll);
    schedule();
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      doc.defaultView?.removeEventListener('resize', schedule);
      onMeasure?.(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frameDocument, device, orientation, scheme, config]);
  const shownPath = here.path + '?' + here.search;
  const lastShown = useRef(shownPath);
  useEffect(() => {
    if (lastShown.current === shownPath) return;
    lastShown.current = shownPath;
    frameDocument?.defaultView?.scrollTo({ top: 0, behavior: 'instant' });
  }, [frameDocument, shownPath]);
  // Thème propre au simulateur, indépendant du choix réel du visiteur.
  useEffect(
    () => (frameDocument ? attachDragScroll(frameDocument) : undefined),
    [frameDocument],
  );
  useEffect(() => {
    const root = frameDocument?.documentElement;
    if (!root) return;
    applyScheme(root, config, scheme);
  }, [frameDocument, scheme, config]);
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

  // Clics dans l'aperçu : les liens de la boutique ouvrent la page voulue dans
  // l'aperçu ; les liens externes ou d'administration restent sans effet.
  function onPreviewClick(event: MouseEvent<HTMLElement>) {
    const link = (event.target as Element).closest('a');
    if (!link) return;
    event.preventDefault();
    event.stopPropagation();
    const href = link.getAttribute('href') ?? '';
    if (href.startsWith('#')) {
      frameDocument?.getElementById(href.slice(1))?.scrollIntoView({ block: 'start' });
      return;
    }
    if (link.target && link.target !== '_self') return;
    const target = parseShopLink(href);
    if (target) go(target.path, target.search);
  }
  // Recherche de l'en-tête : formulaire GET vers /catalogue?q=…
  function onPreviewSubmit(event: FormEvent<HTMLElement>) {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const action = form.getAttribute('action');
    if (!action || (form.method && form.method.toLowerCase() === 'post')) return;
    const target = parseShopLink(action);
    if (!target) return;
    const query = new URLSearchParams();
    new FormData(form).forEach((value, key) => {
      if (typeof value === 'string' && value !== '') query.append(key, value);
    });
    go(target.path, query.size ? '?' + query.toString() : '');
  }

  const validImage = /^(\/(?!\/)|https?:\/\/|data:image\/)/i;
  const safeConfig = {
    ...config,
    logo: validImage.test(config.logo) ? config.logo : defaultLogoLight,
    logoDark: validImage.test(config.logoDark) ? config.logoDark : defaultLogoDark,
  };

  return (
    <SchemeOverride.Provider value={{ scheme, set: setPreviewScheme }}>
    <aside className={'panel stack store-preview' + (expanded ? ' is-expanded' : '')}>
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
      <div className="preview-stage" ref={container}>
      <div
        className={'preview-device preview-device-' + device + ' is-' + orientation}
        style={{ width: width * scale + border * 2, flex: 'none' }}
      >
        <div className="preview-browser-bar">
          <i aria-hidden="true" /><i aria-hidden="true" /><i aria-hidden="true" />
          <button
            type="button"
            className="preview-back"
            onClick={goBack}
            disabled={trail.length < 2}
            aria-label="Revenir à la page précédente de l’aperçu"
          >
            <ArrowLeft size={12} aria-hidden="true" />
          </button>
          <span aria-hidden="true">{'jlshop.fr' + (here.path ? '/' + here.path : '') + here.search}</span>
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
      {actions && <div className="preview-config-actions">{actions}</div>}
      <button
        ref={zoomButton}
        type="button"
        className="preview-zoom-button"
        aria-label={expanded ? 'Fermer l’aperçu agrandi' : 'Agrandir l’aperçu'}
        disabled={!expanded && !frameDocument}
        onClick={() => expanded ? onClose?.() : setZoomOpen(true)}
      >
        {expanded ? <X size={20} aria-hidden="true" className="zoom-icon" /> : <Maximize2 size={20} aria-hidden="true" className="zoom-icon" />}
      </button>
      </div>
      {!expanded && frameDocument && createPortal(
        <dialog
          ref={zoomDialog}
          className="preview-zoom-dialog"
          aria-label="Aperçu agrandi de la boutique"
          onClose={() => setZoomOpen(false)}
          onClick={(event) => {
            if (event.target === event.currentTarget) setZoomOpen(false);
          }}
        >
          {zoomOpen && (
            <StorePreview
            scheme={previewScheme}
            onScheme={setPreviewScheme}
              config={config}
              items={items}
              expanded
              initialDevice={device}
              initialOrientation={orientation}
              onClose={() => setZoomOpen(false)}
              actions={actions}
            />
          )}
        </dialog>,
        document.body,
      )}
      {frameDocument && createPortal(
        <NavigationContext.Provider value={navigation}>
        <div
          className="storefront"
          style={theme(config, scheme === 'dark')}
          onClickCapture={onPreviewClick}
          onSubmitCapture={onPreviewSubmit}
        >
          <Header
            key={'header-' + here.path}
            config={safeConfig}
            path={here.path}
            items={items}
            previewWindow={frameDocument.defaultView ?? undefined}
          />
          <main key={here.path}>
            <StorePage path={here.path} config={config} items={items} />
          </main>
          <Footer config={safeConfig} />
        </div>
        </NavigationContext.Provider>,
        frameDocument.body,
      )}
      {/* L'assistant reste utilisable dans l'aperçu ; ses liens ouvrent
          aussi la page voulue dans l'aperçu. */}
      {frameDocument && config.assistantEnabled && createPortal(
        <NavigationContext.Provider value={navigation}>
        <div
          className="storefront assistant-preview"
          style={theme(config, scheme === 'dark')}
          onClickCapture={onPreviewClick}
        >
          <Assistant config={config} items={items} />
        </div>
        </NavigationContext.Provider>,
        frameDocument.body,
      )}
    </aside>
    </SchemeOverride.Provider>
  );
}
