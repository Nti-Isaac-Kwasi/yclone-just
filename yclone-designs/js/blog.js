import { db, collection, addDoc, Timestamp } from './firebase.js';
import { getPosts } from './data.js';
import { esc, imgTag } from './media.js';

/**
 * Journal listing page: filtering, search, pagination, and newsletter signup
 */
class BlogManager {
  constructor() {
    this.container = document.getElementById('posts-container');
    this.paginationContainer = document.querySelector('.pagination');

    this.currentPage = 1;
    this.postsPerPage = 6;
    this.currentCategory = 'all';
    this.searchQuery = '';
    this.posts = [];
    this.filteredPosts = [];

    this.init();
  }

  async init() {
    this.setupEventListeners();

    const qp = new URLSearchParams(location.search);
    if (qp.get('search')) {
      this.searchQuery = qp.get('search').toLowerCase();
      const si = document.getElementById('search-input');
      if (si) si.value = qp.get('search');
    }
    if (qp.get('category')) {
      this.currentCategory = qp.get('category').toLowerCase();
      document.querySelectorAll('.category-btn').forEach(x => {
        x.classList.toggle('active', x.dataset.category === this.currentCategory);
      });
    }

    await this.loadBlogData();
  }

  async loadBlogData() {
    if (!this.container) return;
    this.container.innerHTML = '<p class="loading-state">Loading articles...</p>';

    try {
      const list = await getPosts();
      if (!list.length) {
        this.container.innerHTML = '<p class="empty">No articles published yet. Check back soon.</p>';
        return;
      }
      this.posts = list.map(p => ({
        id: p.id,
        title: p.title,
        category: p.category.toLowerCase(),
        excerpt: p.excerpt,
        content: p.content,
        date: p.ts
          ? new Date(p.ts).toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric' })
          : 'Recent',
        cover: p.cover,
        ts: p.ts
      }));
      this.filterPosts();
    } catch (error) {
      console.error('Error loading blog:', error);
      this.container.innerHTML = '<p class="empty">Could not load articles right now. Please refresh and try again.</p>';
    }
  }

  setupEventListeners() {
    document.querySelectorAll('.category-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.currentCategory = btn.dataset.category;
        this.currentPage = 1;
        this.filterPosts();
      });
    });

    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value.toLowerCase();
        this.currentPage = 1;
        this.filterPosts();
      });
    }

    if (searchBtn && searchInput) {
      searchBtn.addEventListener('click', () => {
        this.searchQuery = searchInput.value.toLowerCase();
        this.currentPage = 1;
        this.filterPosts();
      });
    }

    const newsletterForm = document.getElementById('sidebar-newsletter');
    if (newsletterForm) {
      newsletterForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleNewsletter(newsletterForm);
      });
    }
  }

  filterPosts() {
    this.filteredPosts = this.posts.filter(post => {
      const categoryMatch = this.currentCategory === 'all' || post.category.includes(this.currentCategory);
      const searchMatch =
        post.title.toLowerCase().includes(this.searchQuery) ||
        post.excerpt.toLowerCase().includes(this.searchQuery);
      return categoryMatch && searchMatch;
    });

    this.renderPosts();
    this.renderPagination();
  }

  renderPosts() {
    if (!this.container) return;
    this.container.innerHTML = '';

    if (this.filteredPosts.length === 0) {
      this.container.innerHTML = '<div class="empty"><h3>No articles found</h3><p>Try adjusting your search or category.</p></div>';
      return;
    }

    const startIndex = (this.currentPage - 1) * this.postsPerPage;
    const displayPosts = this.filteredPosts.slice(startIndex, startIndex + this.postsPerPage);

    displayPosts.forEach(post => {
      const card = document.createElement('article');
      card.className = 'blog-card reveal';
      card.innerHTML = `
        <div class="card-image">
          ${imgTag(post.cover, post.title)}
        </div>
        <div class="card-content">
          <div class="post-meta">
            <span>${esc(post.date)}</span>
            <span>${esc(this.capitalize(post.category))}</span>
          </div>
          <h3><a href="blog-post.html?id=${esc(post.id)}">${esc(post.title)}</a></h3>
          <p>${esc(post.excerpt)}</p>
          <div class="card-footer">
            <a href="blog-post.html?id=${esc(post.id)}" class="read-more">Read article</a>
          </div>
        </div>
      `;
      this.container.appendChild(card);
    });

    if (window.observeReveals) window.observeReveals(this.container);
  }

  renderPagination() {
    if (!this.paginationContainer) return;
    this.paginationContainer.innerHTML = '';

    const totalPages = Math.ceil(this.filteredPosts.length / this.postsPerPage);
    if (totalPages <= 1) return;

    for (let i = 1; i <= totalPages; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `page-btn ${i === this.currentPage ? 'active' : ''}`;
      btn.textContent = String(i);
      btn.addEventListener('click', () => {
        this.currentPage = i;
        this.renderPosts();
        this.renderPagination();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      this.paginationContainer.appendChild(btn);
    }
  }

  handleNewsletter(form) {
    const btn = form.querySelector('button');
    const originalText = btn.textContent;
    btn.textContent = 'Subscribing...';
    btn.disabled = true;

    const email = form.querySelector('input[type=email]').value.trim();
    addDoc(collection(db, 'subscribers'), { email, createdAt: Timestamp.now() })
      .then(() => {
        this.showNotification('Subscribed successfully.', 'success');
        form.reset();
      })
      .catch(() => {
        this.showNotification('Could not subscribe right now. Please try again later.', 'error');
      })
      .finally(() => {
        btn.textContent = originalText;
        btn.disabled = false;
      });
  }

  showNotification(message, type = 'info') {
    const notif = document.createElement('div');
    notif.className = `notification ${type}`;
    notif.textContent = message;
    document.body.appendChild(notif);

    requestAnimationFrame(() => notif.classList.add('show'));
    setTimeout(() => {
      notif.classList.remove('show');
      setTimeout(() => notif.remove(), 300);
    }, 3500);
  }

  capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new BlogManager();
});