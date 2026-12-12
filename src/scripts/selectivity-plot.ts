import { SELECTIVITY_POINTS } from '../data/science';

const points = Array.from(document.querySelectorAll<SVGGElement>('.scatter-point'));
const labelEl = document.getElementById('insp-label');
const virtualNoteEl = document.getElementById('insp-virtual-note');
const contextEl = document.getElementById('insp-context');
const cb2El = document.getElementById('insp-cb2');
const cb1El = document.getElementById('insp-cb1');
const ddgEl = document.getElementById('insp-ddg');
const strainEl = document.getElementById('insp-strain');
const contactsEl = document.getElementById('insp-contacts');
const scoreEl = document.getElementById('insp-score');
const svgWrap = document.getElementById('insp-svg-wrap');
const svgImg = document.getElementById('insp-svg') as HTMLImageElement | null;

function selectPoint(id: string): void {
  const pt = SELECTIVITY_POINTS.find((p) => p.id === id);
  if (!pt) return;

  if (labelEl) labelEl.textContent = pt.label;
  if (virtualNoteEl) {
    if (pt.virtualNote) {
      virtualNoteEl.textContent = pt.virtualNote;
      virtualNoteEl.classList.remove('hidden');
    } else {
      virtualNoteEl.textContent = '';
      virtualNoteEl.classList.add('hidden');
    }
  }
  if (contextEl) contextEl.textContent = pt.context;
  if (cb2El) cb2El.textContent = `${pt.cb2Dg.toFixed(2)} kcal/mol`;
  if (cb1El) cb1El.textContent = `${pt.cb1Dg.toFixed(2)} kcal/mol`;
  if (ddgEl) ddgEl.textContent = `${pt.ddg > 0 ? '+' : ''}${pt.ddg.toFixed(2)} kcal/mol`;
  if (strainEl) strainEl.textContent = pt.strain;
  if (contactsEl) contactsEl.textContent = pt.contacts;
  if (scoreEl) scoreEl.textContent = pt.structuralScore;

  if (svgWrap && svgImg) {
    if (pt.svgPath) {
      svgWrap.classList.remove('hidden');
      svgImg.src = pt.svgPath;
      svgImg.alt = `RDKit ACS-1996 2D chemical depiction of ${pt.label}`;
    } else {
      svgWrap.classList.add('hidden');
    }
  }
}

for (const g of points) {
  const id = g.dataset.pointId;
  if (!id) continue;
  g.addEventListener('click', () => selectPoint(id));
  g.addEventListener('mouseenter', () => selectPoint(id));
  g.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      selectPoint(id);
    }
  });
}
