import { HERO_LIGANDS } from '../data/science';
import type { Cb2Viewer } from '../wasm/cb2_viewer/cb2_viewer_wasm';

type LigandId = (typeof HERO_LIGANDS)[number]['id'];

interface ViewerDebugState {
  mode: 'pending' | 'wasm' | 'fallback';
  wasmRequested: boolean;
  rafActive: boolean;
  reducedMotion: boolean;
  stats: Record<string, unknown> | null;
}

declare global {
  interface Window {
    __cb2ViewerState?: ViewerDebugState;
  }
}

const stageEl = document.getElementById('hero-3d-stage');
const canvasEl = document.getElementById('cb2-canvas') as HTMLCanvasElement | null;
const fallbackImg = document.getElementById('cb2-fallback-img') as HTMLImageElement | null;
const statusPill = document.getElementById('viewer-status-pill');
const statsLine = document.getElementById('viewer-parse-stats');
const subtitleEl = document.getElementById('ligand-subtitle');
const metricEl = document.getElementById('ligand-metric');
const zoomInBtn = document.getElementById('btn-zoom-in');
const zoomOutBtn = document.getElementById('btn-zoom-out');
const resetBtn = document.getElementById('btn-reset-view');
const ligandBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-ligand-btn]'));

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

const state: ViewerDebugState = {
  mode: 'pending',
  wasmRequested: false,
  rafActive: false,
  reducedMotion: motionQuery.matches,
  stats: null,
};
window.__cb2ViewerState = state;

let activeLigand: LigandId = 'bcp';
let viewer: Cb2Viewer | null = null;
let rafId: number | null = null;
let lastTs = 0;
let isVisible = true;
let loadStarted = false;

function hasWebGL2(): boolean {
  try {
    const probe = document.createElement('canvas');
    return Boolean(probe.getContext('webgl2'));
  } catch {
    return false;
  }
}

function applyViewportOffset(): void {
  if (!viewer) return;
  const xNdc = window.innerWidth >= 1024 ? 0.30 : 0.0;
  const yNdc = window.innerWidth >= 1024 ? 0.04 : -0.14;
  viewer.set_viewport_offset(xNdc, yNdc);
}

function updateLigandMetadata(id: LigandId): void {
  activeLigand = id;
  const info = HERO_LIGANDS.find((l) => l.id === id) ?? HERO_LIGANDS[0];
  if (subtitleEl) subtitleEl.textContent = info.subtitle;
  if (metricEl) metricEl.textContent = info.metric;
  for (const btn of ligandBtns) {
    const selected = btn.dataset.ligandBtn === id;
    btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
    btn.classList.toggle('border-[#e08e45]/80', selected);
    btn.classList.toggle('bg-[#e08e45]/10', selected);
    btn.classList.toggle('text-[#f4f1ea]', selected);
    btn.classList.toggle('border-white/12', !selected);
    btn.classList.toggle('bg-white/[0.02]', !selected);
    btn.classList.toggle('text-[#b7b4ac]', !selected);
  }
}

function updateStatusPill(): void {
  if (!statusPill) return;
  if (state.mode === 'fallback') {
    statusPill.textContent = 'Static 6PT0 (no WebGL2)';
    return;
  }
  if (state.mode === 'wasm') {
    statusPill.textContent = state.reducedMotion
      ? 'Live WASM · Static'
      : 'Live Rust/WASM 3D';
  }
}

function syncCanvasSize(): void {
  if (!canvasEl) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.round(canvasEl.clientWidth * dpr));
  const h = Math.max(1, Math.round(canvasEl.clientHeight * dpr));
  if (canvasEl.width !== w || canvasEl.height !== h) {
    canvasEl.width = w;
    canvasEl.height = h;
    viewer?.resize(w, h);
    applyViewportOffset();
  }
}

function stopLoop(): void {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  state.rafActive = false;
}

function startLoopIfNeeded(): void {
  if (!viewer || state.reducedMotion || !isVisible || document.hidden) {
    stopLoop();
    return;
  }
  if (rafId !== null) return;
  lastTs = performance.now();
  state.rafActive = true;

  const tick = (now: number) => {
    if (!viewer || state.reducedMotion || !isVisible || document.hidden) {
      stopLoop();
      return;
    }
    const dt = Math.min((now - lastTs) / 1000, 0.05);
    lastTs = now;
    viewer.render_frame(dt);
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
}

function showFallback(reason: string): void {
  stopLoop();
  state.mode = 'fallback';
  if (canvasEl) {
    canvasEl.classList.add('opacity-0', 'pointer-events-none');
    canvasEl.classList.remove('opacity-100');
  }
  if (fallbackImg) {
    fallbackImg.classList.remove('opacity-0', 'pointer-events-none');
  }
  if (statusPill) statusPill.textContent = reason;
}

function refreshStatsLine(): void {
  if (!viewer || !statsLine) return;
  try {
    const parsed = JSON.parse(viewer.stats_json()) as {
      pdb: string;
      receptor_atoms: number;
      ca_residues: number;
      driver_atoms: number;
      ligand: string;
      ligand_atoms: number;
      ligand_bonds: number;
    };
    state.stats = parsed;
    statsLine.textContent =
      `Rust/WASM parsed PDB ${parsed.pdb} (${parsed.ca_residues} res, ${parsed.receptor_atoms} atoms) + ` +
      `${parsed.ligand} (${parsed.ligand_atoms} atoms, ${parsed.ligand_bonds} bonds) · Drivers I110 / L182 / V261`;
  } catch {
    state.stats = null;
  }
}

async function initWasmViewer(): Promise<void> {
  if (loadStarted || !canvasEl) return;
  loadStarted = true;

  if (!hasWebGL2()) {
    showFallback('Static 6PT0 (no WebGL2)');
    return;
  }

  try {
    state.wasmRequested = true;
    const mod = await import('../wasm/cb2_viewer/cb2_viewer_wasm.js');
    await mod.default();

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvasEl.width = Math.max(1, Math.round(canvasEl.clientWidth * dpr));
    canvasEl.height = Math.max(1, Math.round(canvasEl.clientHeight * dpr));

    viewer = await mod.create_viewer(
      canvasEl,
      activeLigand,
      'dark-science',
      state.reducedMotion,
    );
    applyViewportOffset();
    state.mode = 'wasm';
    refreshStatsLine();
    updateStatusPill();

    canvasEl.classList.remove('opacity-0');
    canvasEl.classList.add('opacity-100');
    fallbackImg?.classList.add('opacity-0', 'pointer-events-none');

    zoomInBtn?.classList.remove('hidden');
    zoomOutBtn?.classList.remove('hidden');
    resetBtn?.classList.remove('hidden');

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => syncCanvasSize()).observe(canvasEl);
    }

    if (state.reducedMotion) {
      viewer.render_frame(0);
    } else {
      startLoopIfNeeded();
    }
  } catch {
    showFallback('Static 6PT0 (no WebGL2)');
  }
}

for (const btn of ligandBtns) {
  btn.addEventListener('click', () => {
    const id = btn.dataset.ligandBtn as LigandId | undefined;
    if (!id) return;
    updateLigandMetadata(id);
    if (!loadStarted) {
      void initWasmViewer();
      return;
    }
    if (viewer) {
      try {
        viewer.set_structure(id);
        refreshStatsLine();
      } catch {
        // Ignore unknown keys.
      }
    }
  });
}

if (canvasEl) {
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  canvasEl.addEventListener('pointerdown', (e) => {
    if (!viewer) return;
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvasEl.setPointerCapture(e.pointerId);
  });

  canvasEl.addEventListener('pointermove', (e) => {
    if (!dragging || !viewer) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    viewer.orbit_delta(dx, dy);
  });

  const endDrag = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    if (canvasEl.hasPointerCapture(e.pointerId)) {
      canvasEl.releasePointerCapture(e.pointerId);
    }
  };
  canvasEl.addEventListener('pointerup', endDrag);
  canvasEl.addEventListener('pointercancel', endDrag);
}

zoomInBtn?.addEventListener('click', () => viewer?.zoom_delta(-0.24));
zoomOutBtn?.addEventListener('click', () => viewer?.zoom_delta(0.24));
resetBtn?.addEventListener('click', () => viewer?.reset_view());

motionQuery.addEventListener('change', (e) => {
  state.reducedMotion = e.matches;
  viewer?.set_reduced_motion(e.matches);
  updateStatusPill();
  if (e.matches) {
    stopLoop();
  } else {
    startLoopIfNeeded();
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopLoop();
  } else {
    startLoopIfNeeded();
  }
});

if (stageEl && typeof IntersectionObserver !== 'undefined') {
  const observer = new IntersectionObserver(
    (entries) => {
      isVisible = Boolean(entries[0]?.isIntersecting);
      if (isVisible) {
        startLoopIfNeeded();
      } else {
        stopLoop();
      }
    },
    { threshold: 0.05 },
  );
  observer.observe(stageEl);
}

if (!state.reducedMotion) {
  window.addEventListener(
    'scroll',
    () => {
      if (!viewer || state.reducedMotion) return;
      const p = Math.min(1, Math.max(0, window.scrollY / Math.max(1, window.innerHeight * 0.9)));
      viewer.set_scroll_progress(p);
    },
    { passive: true },
  );
}

function scheduleLazyWasm(): void {
  if (!hasWebGL2()) {
    showFallback('Static 6PT0 (no WebGL2)');
    return;
  }
  const boot = () => void initWasmViewer();
  const onFirstEngage = () => {
    window.removeEventListener('pointerdown', onFirstEngage);
    window.removeEventListener('keydown', onFirstEngage);
    window.removeEventListener('scroll', onFirstEngage);
    stageEl?.removeEventListener('pointerenter', onFirstEngage);
    boot();
  };
  window.addEventListener('pointerdown', onFirstEngage, { passive: true, once: true });
  window.addEventListener('keydown', onFirstEngage, { passive: true, once: true });
  window.addEventListener('scroll', onFirstEngage, { passive: true, once: true });
  stageEl?.addEventListener('pointerenter', onFirstEngage, { passive: true, once: true });

  const triggerIdle = () => {
    globalThis.setTimeout(boot, 5500);
  };
  if (document.readyState === 'complete') {
    triggerIdle();
  } else {
    window.addEventListener('load', triggerIdle, { once: true });
  }
}

scheduleLazyWasm();
