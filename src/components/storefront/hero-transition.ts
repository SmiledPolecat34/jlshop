/**
 * Transition « zoom puis ouverture » depuis le visuel de l'accueil vers la page
 * produit choisie (maillot de gauche ou de droite). Seules des propriétés
 * composées par le GPU (transform, opacity) sont animées, via une chronologie
 * unique : pas de recalcul de mise en page, donc pas de saccade.
 */
export function playHeroTransition(
  source: HTMLElement,
  side: 'a' | 'b',
  navigate: () => void,
  target: string,
) {
  const rect = source.getBoundingClientRect();
  const chosenSelector = side === 'a' ? '.hero-shirt' : '.hero-shirt-secondary';
  const otherSelector = side === 'a' ? '.hero-shirt-secondary' : '.hero-shirt';
  const chosenSource = source.querySelector<HTMLElement>(chosenSelector);
  const shirtRect = chosenSource?.getBoundingClientRect();
  const from = chosenSource ? getComputedStyle(chosenSource).transform : 'none';

  const clone = source.cloneNode(true) as HTMLElement;
  clone.classList.add('hero-morph');
  clone.setAttribute('aria-hidden', 'true');
  clone.setAttribute('inert', '');
  clone.querySelectorAll('.hero-pick').forEach((node) => node.remove());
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

  // Le maillot choisi glisse vers le centre du panneau en zoomant ; l'autre
  // s'efface, comme la légende.
  const shirt = clone.querySelector<HTMLElement>(chosenSelector);
  if (shirt && shirtRect) {
    const mx = rect.left + rect.width / 2 - (shirtRect.left + shirtRect.width / 2);
    const my = rect.top + rect.height / 2 - (shirtRect.top + shirtRect.height / 2);
    shirt.animate(
      [
        { transform: from === 'none' ? 'none' : from },
        {
          transform: `translate(${mx * 0.7}px,${my * 0.7}px) rotate(-2deg) scale(1.22)`,
          offset: 0.55,
        },
        { transform: `translate(${mx}px,${my}px) rotate(0deg) scale(1.38)` },
      ],
      { duration, easing: 'cubic-bezier(0.45, 0, 0.25, 1)', fill: 'forwards' },
    );
  }
  clone
    .querySelector<HTMLElement>(otherSelector)
    ?.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 520,
      fill: 'forwards',
    });
  clone
    .querySelectorAll<HTMLElement>('.hero-visual-text, .pitch')
    .forEach((node) =>
      node.animate([{ opacity: 1 }, { opacity: 0.35 }], {
        duration,
        fill: 'forwards',
      }),
    );

  // Le fond de la page produit ne doit pas apparaître autour du panneau qui
  // grandit : on ne navigue qu'une fois l'écran entièrement couvert.
  const finish = () => {
    const main = document.querySelector<HTMLElement>('main');
    main?.animate(
      [
        { opacity: 0, transform: 'translateY(28px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 1000, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
    clone
      .animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 900,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        fill: 'forwards',
      })
      .finished.finally(() => clone.remove());
  };
  const started = performance.now();
  grow.finished.then(() => {
    navigate();
    const check = window.setInterval(() => {
      if (location.pathname === target || performance.now() - started > 6000) {
        window.clearInterval(check);
        window.setTimeout(finish, 220);
      }
    }, 50);
  });
}
