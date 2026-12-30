/* Print Room restraint: custom cursor, ink trail, scroll ruler and HUD intentionally removed.
   Keeps window.observeReveals as a safe no-op hook for dynamically rendered Firestore grids. */
(function () {
  window.observeReveals = function (root) {
    var els = (root || document).querySelectorAll('.reveal');
    for (var i = 0; i < els.length; i++) {
      els[i].classList.add('in', 'is-in');
    }
  };
})();
