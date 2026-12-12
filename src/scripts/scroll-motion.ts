import { animate, inView } from 'motion';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!reducedMotion) {
  const cards = document.querySelectorAll<HTMLElement>('.reveal-card');
  for (const card of cards) {
    inView(
      card,
      () => {
        animate(
          card,
          { opacity: [0.55, 1], y: [12, 0] },
          { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
        );
      },
      { amount: 0.1 },
    );
  }
}
