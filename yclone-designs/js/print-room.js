/* Print Room shared transition engine: fast royal blue ink wipe (<500ms) between internal pages.
   Respects prefers-reduced-motion and skips external/hash/modifier clicks. */
(function () {
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WIPE_KEY = 'yc_pr_wipe';

  function ensureWipe() {
    var el = document.getElementById('pr-wipe');
    if (!el) {
      el = document.createElement('div');
      el.id = 'pr-wipe';
      el.setAttribute('aria-hidden', 'true');
      document.body.appendChild(el);
    }
    return el;
  }

  // Wipe off cleanly when arriving from another internal page
  try {
    if (!reduced && sessionStorage.getItem(WIPE_KEY) === '1') {
      sessionStorage.removeItem(WIPE_KEY);
      var wipe = ensureWipe();
      wipe.classList.add('is-out-start');
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          wipe.classList.remove('is-out-start');
          wipe.classList.add('is-out');
          setTimeout(function () {
            if (wipe.parentNode) wipe.remove();
          }, 420);
        });
      });
    } else {
      sessionStorage.removeItem(WIPE_KEY);
    }
  } catch (e) {}

  if (reduced) return;

  var navigating = false;

  document.addEventListener('click', function (e) {
    if (navigating || e.defaultPrevented) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    var link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!link) return;
    if (link.hasAttribute('download') || (link.target && link.target !== '_self')) return;

    var rawHref = link.getAttribute('href') || '';
    if (!rawHref || rawHref.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(rawHref)) return;

    var targetUrl;
    try {
      targetUrl = new URL(link.href, location.href);
    } catch (err) {
      return;
    }

    if (targetUrl.origin !== location.origin) return;
    // Skip same-page hash jumps
    if (targetUrl.pathname === location.pathname && targetUrl.search === location.search) return;
    // Skip admin panel routes so CMS auth stays immediate
    if (/\/admin\//i.test(targetUrl.pathname)) return;

    e.preventDefault();
    navigating = true;

    try {
      sessionStorage.setItem(WIPE_KEY, '1');
    } catch (err) {}

    var wipe = ensureWipe();
    wipe.classList.remove('is-out-start', 'is-out');
    // Force reflow before adding transition class
    void wipe.offsetWidth;
    wipe.classList.add('is-in');

    setTimeout(function () {
      location.href = targetUrl.href;
    }, 340);
  });

  // Restore clean state if browser restores page from bfcache
  addEventListener('pageshow', function (e) {
    if (e.persisted) {
      navigating = false;
      var wipe = document.getElementById('pr-wipe');
      if (wipe) wipe.remove();
    }
  });
})();
