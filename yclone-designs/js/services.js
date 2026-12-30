/**
 * Services page filtering (navigation and scroll reveals are handled by site.js and motion.js)
 */
class ServiceManager {
  constructor() {
    this.buttons = [...document.querySelectorAll('.filter-btn')];
    this.cards = [...document.querySelectorAll('.service-card')];
    if (this.buttons.length && this.cards.length) {
      this.setupFiltering();
    }
  }

  setupFiltering() {
    this.buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        this.buttons.forEach(b => {
          const isActive = b === btn;
          b.classList.toggle('active', isActive);
          b.setAttribute('aria-pressed', String(isActive));
        });
        this.filterCards(btn.getAttribute('data-filter') || 'all');
      });
    });
  }

  filterCards(filterValue) {
    this.cards.forEach(card => {
      const match = filterValue === 'all' || card.getAttribute('data-category') === filterValue;
      card.style.display = match ? '' : 'none';
      if (match) {
        card.classList.add('is-in', 'in');
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new ServiceManager();
});