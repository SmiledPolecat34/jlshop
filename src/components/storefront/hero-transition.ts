/**
 * Transition « zoom puis ouverture » depuis le visuel de l'accueil vers la page
 * produit. Seules des propriétés composées par le GPU (transform, opacity)
 * sont animées, via une unique chronologie : pas de recalcul de mise en page,
 * donc pas de saccade ni de décalage.
 */
export function playHeroTransition(
  source: HTMLElement,
  navigate: () => void,
  target: string,
) {
  const rect = source.getBoundingClientRect();
  const clone = source.cloneNode(true) as HTMLElement;
  clone.classList.add('hero-morph');
  clone.removeAttribute('href');
  clone.setAttribute('aria-hidden', 'true');
  clone.setAttribute('inert', '');
  Object.assign(clone.style, {
    top: rect.top + 'px',
    left: rect.left + 'px',
    width: rect.width + 'px',
    height: rect.height + 'px',
  });
  document.body.append(clone);

  // Échelle uniforme pour couvrir la fenêtre, centrée sur l'écran.
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const scale = Math.max(vw / rect.width, vh / rect.height);
  const dx = (vw - rect.width * scale) / 2 - rect.left;
  const dy = (vh - rect.height * scale) / 2 - rect.top;
  const ease = 'cubic-bezier(0.65, 0, 0.2, 1)';
  const duration = 950;

  const shirt = clone.querySelector<HTMLElement>('.hero-shirt');
  const caption = clone.querySelector<HTMLElement>('.hero-caption');
  const grow = clone.animate(
    [
      { transform: 'translate3d(0,0,0) scale(1)', offset: 0 },
      { transform: 'translate3d(0,0,0) scale(1)', offset: 0.12 },
      {
        transform: `translate3d(${dx}px,${dy}px,0) scale(${scale})`,
        offset: 1,
      },
    ],
    { duration, easing: ease, fill: 'forwards' },
  );
  shirt?.animate(
    [
      { transform: 'rotate(-8deg) scale(1)' },
      { transform: 'rotate(-3deg) scale(1.28)', offset: 0.55 },
      { transform: 'rotate(0deg) scale(1.4)' },
    ],
    { duration, easing: 'cubic-bezier(0.45, 0, 0.25, 1)', fill: 'forwards' },
  );
  caption?.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 280,
    fill: 'forwards',
  });

  // La navigation part tôt : la page produit se prépare derrière le calque.
  window.setTimeout(navigate, 120);

  const finish = () => {
    clone
      .animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 550,
        easing: 'ease-out',
        fill: 'forwards',
      })
      .finished.finally(() => clone.remove());
  };
  const started = performance.now();
  grow.finished.then(() => {
    const check = window.setInterval(() => {
      if (location.pathname === target || performance.now() - started > 5000) {
        window.clearInterval(check);
        // Laisse un cycle d'affichage à la nouvelle page avant le fondu.
        requestAnimationFrame(() => requestAnimationFrame(finish));
      }
    }, 50);
  });
}
