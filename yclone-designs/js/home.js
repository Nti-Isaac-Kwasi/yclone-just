/* Blueprint & Light Table — Home page runtime:
   1. Loads Firestore projects into the illuminated hero blueprint cutouts and numbered sheets strip.
   2. Drives the interactive T-square straightedge slider (auto-reveals in ~1.05s, draggable via mouse/touch/keyboard).
   3. Gently shifts variable Archivo width on scroll.
   4. Supports tap-to-illuminate drafting spec plates on touch devices. */
import { loadProjects, esc } from './projects.js';
import { imgTag } from './media.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const table = document.getElementById('bp-table');
const handle = document.getElementById('bp-tsquare');
const proofStrip = document.getElementById('bp-hero-proofs');
const sheetTrack = document.getElementById('work-grid');
const sheetPrev = document.getElementById('rack-prev');
const sheetNext = document.getElementById('rack-next');

// ---------------------------------------------------------------------------
// 1. T-SQUARE LIGHT TABLE SLIDER (AUTO-REVEAL <1.5s + INTERACTIVE DRAG)
// ---------------------------------------------------------------------------
let pull = reduced ? 1 : 0;
let autoAnimId = 0;
let userInteracted = false;

function setPull(val) {
  pull = Math.max(0, Math.min(1, val));
  if (table) table.style.setProperty('--pull', pull.toFixed(4));
  if (handle) handle.setAttribute('aria-valuenow', String(Math.round(pull * 100)));
}

function runAutoReveal() {
  if (!table || reduced || userInteracted) {
    setPull(1);
    return;
  }

  const start = performance.now();
  const duration = 1050;
  setPull(0.08);

  function frame(now) {
    if (userInteracted) return;
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    setPull(0.08 + eased * 0.92);
    if (t < 1) {
      autoAnimId = requestAnimationFrame(frame);
    } else {
      setPull(1);
    }
  }
  autoAnimId = requestAnimationFrame(frame);
}

let started = false;
function triggerStart() {
  if (started) return;
  started = true;
  runAutoReveal();
}

if (document.documentElement.classList.contains('pr-loading')) {
  addEventListener('pr:loader-done', () => {
    setTimeout(triggerStart, 80);
  }, { once: true });
  setTimeout(triggerStart, 5400);
} else {
  setTimeout(triggerStart, 100);
}

if (table && handle && !reduced) {
  let dragging = false;

  const updateFromClientX = (clientX) => {
    const r = table.getBoundingClientRect();
    if (!r.width) return;
    setPull((clientX - r.left) / r.width);
  };

  const stopDrag = () => {
    if (!dragging) return;
    dragging = false;
    handle.classList.remove('is-dragging');
  };

  handle.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    userInteracted = true;
    cancelAnimationFrame(autoAnimId);
    dragging = true;
    handle.classList.add('is-dragging');
    handle.setPointerCapture && handle.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  });

  handle.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  });

  handle.addEventListener('pointerup', stopDrag);
  handle.addEventListener('pointercancel', stopDrag);

  table.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button')) return;
    userInteracted = true;
    cancelAnimationFrame(autoAnimId);
    dragging = true;
    handle.classList.add('is-dragging');
    updateFromClientX(e.clientX);
  });

  addEventListener('pointermove', (e) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  }, { passive: true });

  addEventListener('pointerup', stopDrag, { passive: true });

  handle.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      userInteracted = true;
      cancelAnimationFrame(autoAnimId);
      setPull(pull - 0.1);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      userInteracted = true;
      cancelAnimationFrame(autoAnimId);
      setPull(pull + 0.1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setPull(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setPull(1);
    }
  });
}

// ---------------------------------------------------------------------------
// 2. SUBTLE ARCHIVO WIDTH SHIFT ON SCROLL + SHEET NAVIGATION
// ---------------------------------------------------------------------------
if (!reduced && table) {
  addEventListener('scroll', () => {
    const ratio = Math.max(0, Math.min(1, scrollY / Math.max(420, innerHeight * 0.7)));
    table.style.setProperty('--hw', (118 - ratio * 16).toFixed(1));
  }, { passive: true });
}

if (sheetTrack && sheetPrev && sheetNext) {
  const scrollBySheet = (dir) => {
    const first = sheetTrack.querySelector('.bp-sheet-card');
    const step = first ? first.getBoundingClientRect().width + 24 : 320;
    sheetTrack.scrollBy({ left: dir * step, behavior: reduced ? 'auto' : 'smooth' });
  };
  sheetPrev.addEventListener('click', () => scrollBySheet(-1));
  sheetNext.addEventListener('click', () => scrollBySheet(1));
}

// ---------------------------------------------------------------------------
// 3. TOUCH TOGGLE FOR SPEC PLATES
// ---------------------------------------------------------------------------
const plates = document.querySelectorAll('.bp-plate');
if (plates.length && matchMedia('(hover: none)').matches) {
  plates.forEach((plate) => {
    plate.addEventListener('click', (e) => {
      if (!plate.classList.contains('is-lit')) {
        e.preventDefault();
        plates.forEach((p) => p.classList.remove('is-lit'));
        plate.classList.add('is-lit');
      }
    });
  });
}

// ---------------------------------------------------------------------------
// 4. LOAD REAL PROJECTS FROM FIRESTORE INTO HERO CUTOUTS + BLUEPRINT SHEETS
// ---------------------------------------------------------------------------
try {
  const all = await loadProjects();
  const featured = all.filter((p) => p.featured);
  const pick = (featured.length ? featured : all).slice(0, 6);

  if (proofStrip && pick.length) {
    proofStrip.innerHTML = pick.slice(0, 3).map((p, i) => `
      <a class="bp-proof-card" href="portfolio.html?project=${esc(p.id)}" aria-label="View ${esc(p.title)}">
        ${imgTag(p.cover, p.title + ' preview', i < 2)}
        <span>${esc(p.title)}</span>
      </a>
    `).join('');
  }

  if (sheetTrack && pick.length) {
    sheetTrack.innerHTML = pick.map((p, i) => `
      <li class="bp-sheet-card">
        <div class="bp-sheet-head">
          <span>FIG. ${String(i + 1).padStart(2, '0')}</span>
          <span>1:1 PROOF</span>
        </div>
        <div class="bp-sheet-shot">${imgTag(p.cover, p.title + ' preview', false)}</div>
        <div class="bp-sheet-foot">
          <div>
            <h3><a href="portfolio.html?project=${esc(p.id)}">${esc(p.title)}</a></h3>
            <span class="cat">${esc(p.category)}</span>
          </div>
          <span class="bp-sheet-yr">${esc(p.year)}</span>
        </div>
      </li>
    `).join('');
  }
} catch (err) {
  console.error('Portfolio unavailable, keeping fallback sheets', err);
}
