'use client';

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { StoreConfig } from '@/commerce/config';
import { accessibleLabel } from '@/commerce/accessibility';

export function ReviewScroller({ children, config }: { children: ReactNode; config: StoreConfig }) {
  const rail = useRef<HTMLDivElement>(null);
  const animation = useRef<number | null>(null);
  const direction = useRef(0);
  const speed = useRef(0);
  const position = useRef(0);
  const lastFrame = useRef<number | null>(null);
  // Flèches grisées quand on est au bout de la liste de ce côté.
  const [edges, setEdges] = useState({ start: true, end: false });

  function measureEdges() {
    const element = rail.current;
    if (!element) return;
    const start = element.scrollLeft <= 1;
    const end = element.scrollLeft + element.clientWidth >= element.scrollWidth - 1;
    setEdges((previous) =>
      previous.start === start && previous.end === end ? previous : { start, end },
    );
  }

  function stopImmediately() {
    direction.current = 0;
    if (animation.current !== null) cancelAnimationFrame(animation.current);
    animation.current = null;
    speed.current = 0;
    lastFrame.current = null;
  }

  useEffect(() => {
    const element = rail.current;
    // Mesure initiale et à chaque changement de taille (dézoom, rotation…).
    const observer = element ? new ResizeObserver(measureEdges) : null;
    if (element) observer?.observe(element);
    return () => {
      observer?.disconnect();
      if (animation.current !== null) cancelAnimationFrame(animation.current);
    };
  }, []);

  function moveAtEdge(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse' ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      stopImmediately();
      return;
    }
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const edge = Math.min(80, bounds.width * 0.18);
    const next = x < edge ? -1 : x > bounds.width - edge ? 1 : 0;
    direction.current = next;
    if (!next && animation.current === null) return;
    if (animation.current !== null) return;
    position.current = rail.current?.scrollLeft ?? 0;
    const tick = (time: number) => {
      const element = rail.current;
      if (!element) {
        stopImmediately();
        return;
      }
      const elapsed = lastFrame.current === null ? 16 : Math.min(time - lastFrame.current, 40);
      lastFrame.current = time;
      const blend = 1 - Math.exp(-elapsed / 120);
      speed.current += (direction.current * 0.24 - speed.current) * blend;
      if (!direction.current && Math.abs(speed.current) < 0.005) {
        stopImmediately();
        return;
      }
      position.current = Math.max(0, Math.min(
        element.scrollWidth - element.clientWidth,
        position.current + speed.current * elapsed,
      ));
      element.scrollLeft = position.current;
      animation.current = requestAnimationFrame(tick);
    };
    animation.current = requestAnimationFrame(tick);
  }

  function move(direction: number) {
    stopImmediately();
    const element = rail.current;
    if (!element) return;
    const card = element.querySelector<HTMLElement>('.review-card');
    const distance = (card?.offsetWidth ?? element.clientWidth) + 16;
    element.scrollBy({
      left: direction * distance,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }

  return (
    <div className="review-scroller">
      <div className="review-controls" role="group" aria-label={accessibleLabel(config, 'reviewControls')}>
        <button type="button" aria-label={accessibleLabel(config, 'reviewPrevious')} disabled={edges.start} onClick={() => move(-1)}>
          <ArrowLeft size={18} aria-hidden="true" />
        </button>
        <button type="button" aria-label={accessibleLabel(config, 'reviewNext')} disabled={edges.end} onClick={() => move(1)}>
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
      <div
        ref={rail}
        className="review-grid"
        role="region"
        aria-label={accessibleLabel(config, 'reviewRegion')}
        tabIndex={0}
        onScroll={measureEdges}
        onPointerMove={moveAtEdge}
        onPointerLeave={stopImmediately}
      >
        {children}
      </div>
    </div>
  );
}
