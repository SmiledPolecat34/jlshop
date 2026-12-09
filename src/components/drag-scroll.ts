/**
 * Fait défiler au glisser (souris ou stylet maintenu enfoncé) les rangées de
 * navigation qui débordent en largeur. Le tactile garde son défilement natif.
 * Un seul écouteur par document : il couvre aussi l'iframe du simulateur.
 */
const selector =
  '.league-nav, .chat-chips, .tracking-chips, .facet-options.chips, [data-drag-scroll]';
const threshold = 5;

export function attachDragScroll(doc: Document) {
  let box: HTMLElement | null = null;
  let startX = 0;
  let startScroll = 0;
  let dragging = false;

  const down = (event: PointerEvent) => {
    if (event.button !== 0 || event.pointerType === 'touch') return;
    const target = (event.target as Element | null)?.closest<HTMLElement>(selector);
    if (!target || target.scrollWidth <= target.clientWidth) return;
    box = target;
    startX = event.clientX;
    startScroll = target.scrollLeft;
    dragging = false;
  };
  const move = (event: PointerEvent) => {
    if (!box) return;
    const delta = event.clientX - startX;
    if (!dragging && Math.abs(delta) < threshold) return;
    if (!dragging) {
      dragging = true;
      box.classList.add('is-dragging');
    }
    box.scrollLeft = startScroll - delta;
  };
  const end = () => {
    if (box && dragging) {
      // Le relâchement ne doit pas ouvrir le lien survolé.
      const swallow = (event: Event) => {
        event.preventDefault();
        event.stopPropagation();
      };
      doc.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => doc.removeEventListener('click', swallow, true), 0);
      box.classList.remove('is-dragging');
    }
    box = null;
    dragging = false;
  };

  doc.addEventListener('pointerdown', down);
  doc.addEventListener('pointermove', move);
  doc.addEventListener('pointerup', end);
  doc.addEventListener('pointercancel', end);
  return () => {
    doc.removeEventListener('pointerdown', down);
    doc.removeEventListener('pointermove', move);
    doc.removeEventListener('pointerup', end);
    doc.removeEventListener('pointercancel', end);
  };
}
