/* THE FIRST PULL — Print Room Loading Screen
   - Shown once per visit session (or anytime via ?loader)
   - Uses assets/brand/loader.svg if present; falls back to the YCLONE Y-mark drawn stroke-by-stroke
   - Tracks real loading of fonts and home hero portrait (never waits for portfolio gallery)
   - 2.5–3.5s nominal duration, hard cap 4.8s, Skip button visible immediately
   - Respects prefers-reduced-motion */
(function () {
  var SEEN_KEY = 'yc_first_pull_seen';
  var forcePreview = /[?&]loader\b/.test(location.search);
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var alreadySeen = false;
  try {
    alreadySeen = sessionStorage.getItem(SEEN_KEY) === '1';
  } catch (e) {}

  if (!forcePreview && alreadySeen) {
    document.documentElement.classList.remove('pr-loading');
    window.dispatchEvent(new CustomEvent('pr:loader-done'));
    return;
  }

  // Temporary fallback mark (used ONLY when assets/brand/loader.svg is missing)
  var FALLBACK_SVG =
    '<svg viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Yclone mark">' +
      '<rect class="pr-shirt-fill" x="34" y="34" width="172" height="172"/>' +
      '<rect x="26" y="26" width="188" height="188" stroke="#0E1A2B" stroke-width="3.5"/>' +
      '<line x1="26" y1="54" x2="214" y2="54" stroke="#0E1A2B" stroke-width="2"/>' +
      '<line x1="26" y1="186" x2="214" y2="186" stroke="#0E1A2B" stroke-width="2"/>' +
      '<path d="M74 78 L120 138 L166 78" stroke="#0E1A2B" stroke-width="14" stroke-linecap="square" stroke-linejoin="miter"/>' +
      '<line x1="120" y1="138" x2="120" y2="174" stroke="#0E1A2B" stroke-width="14" stroke-linecap="square"/>' +
      '<path class="pr-y-cream" d="M74 78 L120 138 L166 78 M120 138 L120 174" stroke="#F4F2EC" stroke-width="14" stroke-linecap="square" stroke-linejoin="miter" opacity="0"/>' +
    '</svg>';

  var loader = document.createElement('div');
  loader.id = 'pr-loader';
  loader.setAttribute('role', 'dialog');
  loader.setAttribute('aria-modal', 'true');
  loader.setAttribute('aria-label', 'Loading Yclone print room');
  loader.innerHTML =
    '<div class="pr-loader-top">' +
      '<span class="pr-loader-label">Yclone Drafting Table · DRG YC-001</span>' +
      '<button type="button" class="pr-loader-skip" id="pr-skip-btn">Skip intro &rarr;</button>' +
    '</div>' +
    '<div class="pr-loader-stage">' +
      '<div class="pr-art-bed" id="pr-art-bed">' +
        '<span class="pr-reg pr-corner-reg tl" aria-hidden="true"><i></i></span>' +
        '<span class="pr-reg pr-corner-reg tr" aria-hidden="true"><i></i></span>' +
        '<span class="pr-reg pr-corner-reg bl" aria-hidden="true"><i></i></span>' +
        '<span class="pr-reg pr-corner-reg br" aria-hidden="true"><i></i></span>' +
      '</div>' +
      '<div class="pr-loader-readout">' +
        '<div class="pr-loader-pct"><span id="pr-pct">00</span><sup>%</sup></div>' +
        '<div class="pr-loader-status" id="pr-status" aria-live="polite">Warming light table</div>' +
      '</div>' +
    '</div>' +
    '<div class="pr-loader-bottom">' +
      '<span class="pr-loader-label">Scale 1:1</span>' +
      '<span class="pr-loader-label">Accra, Ghana</span>' +
    '</div>' +
    '<div class="pr-loader-track" aria-hidden="true"><div class="pr-loader-bar" id="pr-bar"></div></div>' +
    '<div class="pr-flood" aria-hidden="true">' +
      '<div class="pr-flood-word">YCLONE</div>' +
      '<div class="pr-flood-sub">Blueprint sheet ready</div>' +
    '</div>';

  document.documentElement.classList.add('pr-loading');
  document.body.appendChild(loader);

  var bed = document.getElementById('pr-art-bed');
  var pctEl = document.getElementById('pr-pct');
  var statusEl = document.getElementById('pr-status');
  var barEl = document.getElementById('pr-bar');
  var skipBtn = document.getElementById('pr-skip-btn');

  var finished = false;
  var startTime = performance.now();
  var NOMINAL_MIN_MS = 2500;
  var HARD_CAP_MS = 4800;

  var strokes = [];
  var strokeLengths = [];
  var totalLength = 0;
  var creamEcho = null;

  function markSeen() {
    try {
      sessionStorage.setItem(SEEN_KEY, '1');
    } catch (e) {}
  }

  function finish(mode) {
    if (finished) return;
    finished = true;
    markSeen();

    if (mode === 'skip' || reduced) {
      loader.classList.add('is-fading');
      document.documentElement.classList.remove('pr-loading');
      window.dispatchEvent(new CustomEvent('pr:loader-done', { detail: { skipped: mode === 'skip' } }));
      setTimeout(function () {
        if (loader.parentNode) loader.remove();
      }, 300);
      return;
    }

    // 100%: squeegee floods screen with royal blue, prints "YCLONE" in cream, then peels upward
    loader.classList.add('is-locking', 'is-flooding');
    if (creamEcho) creamEcho.setAttribute('opacity', '1');

    setTimeout(function () {
      document.documentElement.classList.remove('pr-loading');
      window.dispatchEvent(new CustomEvent('pr:loader-done', { detail: { skipped: false } }));
      loader.classList.add('is-peeling');
      setTimeout(function () {
        if (loader.parentNode) loader.remove();
      }, 660);
    }, 560);
  }

  skipBtn.addEventListener('click', function () {
    finish('skip');
  });

  function setupStrokes(svgEl) {
    bed.appendChild(svgEl);
    creamEcho = svgEl.querySelector('.pr-y-cream');

    // Identify optional shirt fill element inside supplied loader.svg
    var shirtNodes = svgEl.querySelectorAll('#shirt, .shirt, [data-fill="shirt"], .pr-shirt-fill');
    for (var s = 0; s < shirtNodes.length; s++) {
      shirtNodes[s].classList.add('pr-shirt-fill');
    }

    // Collect drawable single-line primitives in document order (table -> body -> face -> hands)
    var candidates = svgEl.querySelectorAll('path, line, polyline, polygon, circle, ellipse, rect');
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (el.classList.contains('pr-shirt-fill') || el.classList.contains('pr-y-cream')) continue;
      if (typeof el.getTotalLength !== 'function') continue;

      var len = 0;
      try {
        len = el.getTotalLength();
      } catch (err) {
        continue;
      }
      if (!len || !isFinite(len)) continue;

      // Ensure crisp ink stroke for SVG stroke-dashoffset drawing
      if (!el.getAttribute('stroke') || el.getAttribute('stroke') === 'none') {
        el.setAttribute('stroke', '#0E1A2B');
      }
      if (!el.getAttribute('fill')) {
        el.setAttribute('fill', 'none');
      }

      el.style.strokeDasharray = String(len);
      el.style.strokeDashoffset = String(reduced ? 0 : len);
      strokes.push(el);
      strokeLengths.push(len);
      totalLength += len;
    }

    if (totalLength === 0) totalLength = 1;
  }

  function applyStrokeProgress(drawRatio) {
    var target = Math.max(0, Math.min(1, drawRatio)) * totalLength;
    var acc = 0;
    for (var i = 0; i < strokes.length; i++) {
      var len = strokeLengths[i];
      var el = strokes[i];
      if (target >= acc + len) {
        el.style.strokeDashoffset = '0';
      } else if (target <= acc) {
        el.style.strokeDashoffset = String(len);
      } else {
        var remaining = len - (target - acc);
        el.style.strokeDashoffset = String(remaining);
      }
      acc += len;
    }
  }

  // Load supplied assets/brand/loader.svg if it exists, otherwise use temporary Y-mark placeholder
  function loadArtwork() {
    return fetch('assets/brand/loader.svg', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('missing');
        var ct = res.headers.get('content-type') || '';
        return res.text().then(function (txt) {
          if (!/<svg[\s>]/i.test(txt) && ct.indexOf('svg') === -1) throw new Error('invalid');
          var doc = new DOMParser().parseFromString(txt, 'image/svg+xml');
          var svg = doc.querySelector('svg');
          if (!svg || doc.querySelector('parsererror')) throw new Error('parse');
          svg.removeAttribute('width');
          svg.removeAttribute('height');
          return svg;
        });
      })
      .catch(function () {
        var wrap = document.createElement('div');
        wrap.innerHTML = FALLBACK_SVG;
        return wrap.firstElementChild;
      });
  }

  // Track real loading of fonts + home hero portrait ONLY (never every portfolio image)
  var assetsLoaded = 0;
  var assetsTotal = 2; // 1: fonts, 2: hero portrait

  function markAssetDone() {
    assetsLoaded = Math.min(assetsTotal, assetsLoaded + 1);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(markAssetDone).catch(markAssetDone);
  } else {
    markAssetDone();
  }

  function watchHeroImage() {
    var img = document.getElementById('hero-portrait');
    if (!img) {
      markAssetDone();
      return;
    }
    if (img.complete) {
      markAssetDone();
      return;
    }
    img.addEventListener('load', markAssetDone, { once: true });
    img.addEventListener('error', markAssetDone, { once: true });
  }
  watchHeroImage();

  // Safety net so assetsTotal always settles well before hard cap
  setTimeout(function () {
    assetsLoaded = assetsTotal;
  }, 3600);

  loadArtwork().then(function (svg) {
    if (finished) return;
    setupStrokes(svg);

    if (reduced) {
      applyStrokeProgress(1);
      pctEl.textContent = '100';
      statusEl.textContent = 'Print ready';
      barEl.style.transform = 'scaleX(1)';
      loader.classList.add('is-locking');
      setTimeout(function () {
        finish('reduced');
      }, 360);
      return;
    }

    var shownPct = 0;
    var lastStatus = 'Warming light table';

    function step(now) {
      if (finished) return;
      var elapsed = now - startTime;
      var timeRatio = Math.min(1, elapsed / NOMINAL_MIN_MS);
      var realRatio = assetsLoaded / assetsTotal;

      // Blend real loading progress with smooth minimum drawing duration
      var rawTarget = Math.min(1, realRatio * 0.55 + timeRatio * 0.45);
      // Allow reaching 100% cleanly once both real assets settle and min time passes, OR at hard cap
      if ((assetsLoaded >= assetsTotal && elapsed >= NOMINAL_MIN_MS) || elapsed >= HARD_CAP_MS) {
        rawTarget = 1;
      } else {
        rawTarget = Math.min(0.96, rawTarget);
      }

      // Exponential smoothing so percentage never jumps
      shownPct += (rawTarget * 100 - shownPct) * 0.14;
      if (rawTarget === 1 && shownPct > 99.1) shownPct = 100;

      var display = Math.min(100, Math.round(shownPct));
      pctEl.textContent = String(display).padStart(2, '0');
      barEl.style.transform = 'scaleX(' + (shownPct / 100).toFixed(4) + ')';

      // 0–80%: draw strokes progressively
      applyStrokeProgress(shownPct / 80);

      // Update status copy cleanly
      var nextStatus = shownPct < 36 ? 'Warming light table' : shownPct < 74 ? 'Aligning grid' : 'Tracing blueprint';
      if (nextStatus !== lastStatus) {
        lastStatus = nextStatus;
        statusEl.textContent = nextStatus;
      }

      // 80–100%: lock registration marks and fill accent/shirt with royal blue
      if (shownPct >= 80) {
        loader.classList.add('is-locking');
      }

      if (shownPct >= 100) {
        setTimeout(function () {
          finish('complete');
        }, 180);
        return;
      }

      requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  });
})();
