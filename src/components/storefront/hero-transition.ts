/**
 * Transition « zoom puis ouverture » depuis le visuel de l'accueil vers la page
 * produit choisie (maillot de gauche ou de droite).
 *
 * Optimisations de fluidité :
 * - seules des propriétés composées par le GPU sont animées (transform,
 *   opacity), sur une chronologie unique ;
 * - le clone reprend exactement l'état survolé (ombre, voile, légende) : aucun
 *   saut visuel au moment du clic ;
 * - un fond neutre apparaît sous le panneau, puis la navigation part pendant
 *   l'agrandissement : le rendu de la page produit a lieu derrière le calque
 *   et ne bloque plus la fin de l'animation ;
 * - le fondu final démarre dès que la page et sa première image sont prêtes.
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

  const clone = source.cloneNode(true) as HTMLElement;
  clone.classList.add('hero-morph');
  clone.setAttribute('aria-hidden', 'true');
  clone.setAttribute('inert', '');
  Object.assign(clone.style, {
    top: rect.top + 'px',
    left: rect.left + 'px',
    width: rect.width + 'px',
    height: rect.height + 'px',
  });

  // Reprend l'état survolé du original pour éviter tout saut au premier cadre.
  const freeze = (selector: string) => {
    const from = source.querySelector<HTMLElement>(selector);
    const to = clone.querySelector<HTMLElement>(selector);
    if (!from || !to) return;
    const style = getComputedStyle(from);
    to.style.transition = 'none';
    to.style.transform = style.transform;
    to.style.filter = style.filter;
    to.style.opacity = style.opacity;
  };
  freeze('.hero-shirt');
  freeze('.hero-shirt-secondary');
  source
    .querySelectorAll<HTMLElement>('.hero-pick')
    .forEach((pick, index) => {
      const twin = clone.querySelectorAll<HTMLElement>('.hero-pick')[index];
      if (!twin) return;
      twin.style.transition = 'none';
      twin.style.backgroundColor = getComputedStyle(pick).backgroundColor;
    });
  clone
    .querySelectorAll('img')
    .forEach((image) => image.setAttribute('decoding', 'sync'));

  // Fond neutre sous le panneau : cache l'accueil puis la page en cours de rendu.
  const backdrop = document.createElement('div');
  backdrop.className = 'hero-morph-backdrop';
  backdrop.style.backgroundColor =
    getComputedStyle(document.body).backgroundColor;
  (source.closest('.storefront') ?? document.body).append(backdrop, clone);

  // Échelle uniforme pour couvrir la fenêtre, centrée sur l'écran.
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const scale = Math.max(vw / rect.width, vh / rect.height);
  const dx = (vw - rect.width * scale) / 2 - rect.left;
  const dy = (vh - rect.height * scale) / 2 - rect.top;
  const duration = 900;

  const grow = clone.animate(
    [
      { transform: 'translate3d(0,0,0) scale(1)' },
      {
        transform: `translate3d(${dx}px,${dy}px,0) scale(${scale})`,
      },
    ],
    { duration, easing: 'cubic-bezier(0.7, 0, 0.2, 1)', fill: 'forwards' },
  );
  backdrop.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: duration * 0.4,
    easing: 'ease-out',
    fill: 'forwards',
  });

  // Le maillot choisi glisse vers le centre du panneau en zoomant ; l'autre
  // s'efface, comme la légende et le voile de survol.
  const shirt = clone.querySelector<HTMLElement>(chosenSelector);
  if (shirt && shirtRect) {
    const mx =
      rect.left + rect.width / 2 - (shirtRect.left + shirtRect.width / 2);
    const my =
      rect.top + rect.height / 2 - (shirtRect.top + shirtRect.height / 2);
    shirt.animate(
      [
        { transform: getComputedStyle(shirt).transform },
        {
          transform: `translate(${mx}px,${my}px) rotate(0deg) scale(1.35)`,
        },
      ],
      {
        duration,
        easing: 'cubic-bezier(0.5, 0, 0.2, 1)',
        fill: 'forwards',
      },
    );
  }
  const fadeOut = (selector: string, time: number) =>
    clone
      .querySelectorAll<HTMLElement>(selector)
      .forEach((node) =>
        node.animate([{ opacity: getComputedStyle(node).opacity }, { opacity: 0 }], {
          duration: time,
          fill: 'forwards',
        }),
      );
  fadeOut(otherSelector, 450);
  fadeOut('.hero-caption', 250);
  clone.querySelectorAll<HTMLElement>('.hero-pick').forEach((pick) =>
    pick.animate([{ backgroundColor: pick.style.backgroundColor }, { backgroundColor: 'transparent' }], {
      duration: 350,
      fill: 'forwards',
    }),
  );
  clone
    .querySelectorAll<HTMLElement>('.hero-visual-text, .pitch')
    .forEach((node) =>
      node.animate([{ opacity: 1 }, { opacity: 0.3 }], {
        duration,
        fill: 'forwards',
      }),
    );

  // La navigation part pendant l'agrandissement, une fois le fond opaque.
  const started = performance.now();
  window.setTimeout(navigate, duration * 0.42);

  let revealed = false;
  const reveal = () => {
    if (revealed) return;
    revealed = true;
    document.querySelector<HTMLElement>('main')?.animate(
      [
        { opacity: 0, transform: 'translateY(24px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 900, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
    const options: KeyframeAnimationOptions = {
      duration: 800,
      easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      fill: 'forwards',
    };
    backdrop.animate([{ opacity: 1 }, { opacity: 0 }], options);
    clone
      .animate([{ opacity: 1 }, { opacity: 0 }], options)
      .finished.finally(() => {
        clone.remove();
        backdrop.remove();
      });
  };
  const ready = () => {
    if (location.pathname !== target) return false;
    const image = document.querySelector<HTMLImageElement>('main img');
    return !image || image.complete;
  };
  grow.finished.then(() => {
    const poll = () => {
      if (ready() || performance.now() - started > 6000) reveal();
      else requestAnimationFrame(poll);
    };
    poll();
  });
}
