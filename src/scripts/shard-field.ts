const canvas = document.getElementById('shard-field-canvas') as HTMLCanvasElement | null;
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

if (canvas) {
  const ctx = canvas.getContext('2d');
  let rafId: number | null = null;
  let visible = false;
  let t = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  };

  const cubicPoint = (
    p0: [number, number],
    p1: [number, number],
    p2: [number, number],
    p3: [number, number],
    u: number,
  ): [number, number] => {
    const m = 1 - u;
    return [
      m * m * m * p0[0] + 3 * m * m * u * p1[0] + 3 * m * u * u * p2[0] + u * u * u * p3[0],
      m * m * m * p0[1] + 3 * m * m * u * p1[1] + 3 * m * u * u * p2[1] + u * u * u * p3[1],
    ];
  };

  const drawFrame = () => {
    if (!ctx) return;
    resize();
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const isMobile = w < 760 * Math.min(window.devicePixelRatio || 1, 2);
    if (isMobile) return;

    const lanes = [0.23, 0.41, 0.59, 0.77];
    const leftX = w * 0.28;
    const midLeftX = w * 0.36;
    const midRightX = w * 0.64;
    const rightX = w * 0.72;
    const midY = h * 0.5;

    lanes.forEach((yf, idx) => {
      const y = h * yf;
      const isGpu = idx === 3;
      const strokeCol = isGpu ? 'rgba(224, 142, 69, 0.32)' : 'rgba(244, 241, 234, 0.14)';

      ctx.lineWidth = Math.max(1, window.devicePixelRatio || 1);
      ctx.strokeStyle = strokeCol;

      ctx.beginPath();
      ctx.moveTo(leftX, midY);
      ctx.bezierCurveTo(w * 0.32, midY, w * 0.32, y, midLeftX, y);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(midRightX, y);
      ctx.bezierCurveTo(w * 0.68, y, w * 0.68, midY, rightX, midY);
      ctx.stroke();

      if (!motionQuery.matches) {
        const u1 = (t * 0.38 + idx * 0.22) % 1;
        const [px1, py1] = cubicPoint([leftX, midY], [w * 0.32, midY], [w * 0.32, y], [midLeftX, y], u1);
        const [px2, py2] = cubicPoint([midRightX, y], [w * 0.68, y], [w * 0.68, midY], [rightX, midY], u1);
        ctx.fillStyle = isGpu ? '#e08e45' : '#f4f1ea';
        for (const [px, py] of [
          [px1, py1],
          [px2, py2],
        ]) {
          ctx.beginPath();
          ctx.arc(px, py, 2.2 * Math.min(window.devicePixelRatio || 1, 2), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });
  };

  const loop = () => {
    if (!visible || motionQuery.matches || document.hidden) {
      rafId = null;
      return;
    }
    t += 0.016;
    drawFrame();
    rafId = requestAnimationFrame(loop);
  };

  const start = () => {
    drawFrame();
    if (!motionQuery.matches && visible && !document.hidden && rafId === null) {
      rafId = requestAnimationFrame(loop);
    }
  };

  if (typeof IntersectionObserver !== 'undefined') {
    new IntersectionObserver((entries) => {
      visible = Boolean(entries[0]?.isIntersecting);
      if (visible) {
        start();
      } else if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }).observe(canvas);
  } else {
    visible = true;
    start();
  }

  window.addEventListener('resize', drawFrame, { passive: true });
  motionQuery.addEventListener('change', () => {
    if (motionQuery.matches && rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    start();
  });
}
