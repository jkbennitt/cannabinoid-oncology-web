import { animate, inView, scroll } from 'motion';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!reducedMotion) {
  const progressBar = document.getElementById('pipeline-progress-bar');
  const pipelineSection = document.getElementById('pipeline');

  if (progressBar && pipelineSection) {
    scroll(animate(progressBar, { scaleY: [0, 1] }, { ease: 'linear' }), {
      target: pipelineSection,
      offset: ['start 75%', 'end 80%'],
    });
  }

  const cards = document.querySelectorAll<HTMLElement>('.reveal-card');
  for (const card of cards) {
    inView(
      card,
      () => {
        animate(
          card,
          { opacity: [0.35, 1], y: [18, 0] },
          { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
        );
      },
      { amount: 0.12 },
    );
  }
}
