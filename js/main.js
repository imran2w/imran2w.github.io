'use strict';

/* =====================================================
   Portfolio — main.js
   Vanilla JS, no dependencies beyond Bootstrap 5.3
   ===================================================== */

/* ─── Navbar: add shadow class on scroll ──────────── */
(function initNavbar() {
  const nav = document.getElementById('mainNav');
  if (!nav) return;

  const onScroll = () => {
    nav.classList.toggle('scrolled', window.scrollY > 20);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

/* ─── Theme toggle (initial theme is set inline in <head>) */
(function initThemeToggle() {
  const btn = document.getElementById('themeToggle');
  if (!btn) return;

  const KEY    = 'imran-theme';
  const COLORS = { light: '#f6f7fb', dark: '#0f1117' };
  const root   = document.documentElement;
  const icon   = btn.querySelector('i');

  function apply(theme) {
    root.setAttribute('data-bs-theme', theme);
    btn.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`);
    icon.className = `bi ${theme === 'dark' ? 'bi-sun-fill' : 'bi-moon-stars-fill'}`;
    // Browser UI colour follows the active theme
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = COLORS[theme];
  }

  btn.addEventListener('click', () => {
    const next = root.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(KEY, next); } catch (e) { /* storage blocked: applies to this visit only */ }
    apply(next);
  });

  apply(root.getAttribute('data-bs-theme'));
  btn.hidden = false;
})();

/* ─── Offcanvas: close on any side-nav link click ─── */
(function initSideMenu() {
  const offcanvasEl = document.getElementById('sideMenu');
  if (!offcanvasEl) return;

  const closeBtn = offcanvasEl.querySelector('[data-bs-dismiss="offcanvas"]');
  const links    = offcanvasEl.querySelectorAll('.side-nav-link, .side-nav-cta');

  links.forEach(link => {
    link.addEventListener('click', () => {
      // Prefer Bootstrap API if available, fall back to clicking the close button
      if (window.bootstrap && window.bootstrap.Offcanvas) {
        const instance = window.bootstrap.Offcanvas.getInstance(offcanvasEl)
          || window.bootstrap.Offcanvas.getOrCreateInstance(offcanvasEl);
        instance.hide();
      } else if (closeBtn) {
        closeBtn.click();
      }
    });
  });
})();

/* ─── Active nav-link on scroll (IntersectionObserver) */
(function initActiveLinks() {
  const sections = document.querySelectorAll('section[id], footer[id]');
  // Desktop nav links + offcanvas side links
  const links = document.querySelectorAll('#mainNav .nav-link, #sideMenu .side-nav-link');
  if (!sections.length || !links.length) return;

  const sectionMap = new Map();
  sections.forEach(s => {
    const matched = [...links].filter(l => l.getAttribute('href') === `#${s.dataset.nav || s.id}`);
    if (matched.length) sectionMap.set(s, matched);
  });

  // A link can cover several sections (data-nav), so track which ones are visible
  const visible = new Set();
  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => visible[entry.isIntersecting ? 'add' : 'delete'](entry.target));
      const active = new Set([...visible].flatMap(s => sectionMap.get(s) || []));
      links.forEach(l => l.classList.toggle('active', active.has(l)));
    },
    { rootMargin: '-50% 0px -50% 0px' }
  );

  sections.forEach(s => observer.observe(s));
})();



/* ─── Animate progress bars when visible ─────────── */
(function initProgressBars() {
  const bars = document.querySelectorAll('.progress-bar');
  if (!bars.length) return;

  // Store target widths then reset to 0 so we can animate
  bars.forEach(bar => {
    bar.dataset.target = bar.style.width;
    bar.style.width    = '0%';
  });

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const bar = entry.target;
        bar.style.width = bar.dataset.target;
        observer.unobserve(bar);
      });
    },
    { threshold: 0.3 }
  );

  bars.forEach(bar => observer.observe(bar));
})();

/* ─── Scroll-to-top button ────────────────────────── */
(function initScrollTop() {
  const btn = document.getElementById('scrollTop');
  if (!btn) return;

  window.addEventListener(
    'scroll',
    () => btn.classList.toggle('visible', window.scrollY > 400),
    { passive: true }
  );

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();

/* ─── Logo strip: slide unless reduced motion is requested ── */
(function initLogoStrip() {
  const strip = document.querySelector('.logo-strip');
  const btn   = document.getElementById('logoStripToggle');
  if (!strip || !btn) return;

  const list   = strip.querySelector('.logo-strip__list');
  const icon   = btn.querySelector('i');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let copy = null;

  function update() {
    const slide = !reduce.matches;
    if (slide && !copy) {
      // Second copy makes the loop seamless; hidden from screen readers
      copy = list.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      list.after(copy);
    } else if (!slide && copy) {
      copy.remove();
      copy = null;
    }
    strip.classList.toggle('is-sliding', slide);
    btn.hidden = !slide;
  }

  btn.addEventListener('click', () => {
    const paused = strip.classList.toggle('is-paused');
    btn.setAttribute('aria-label', paused ? 'Play sliding logos' : 'Pause sliding logos');
    icon.className = `bi ${paused ? 'bi-play-fill' : 'bi-pause-fill'}`;
  });

  reduce.addEventListener('change', update);
  update();
})();

/* ─── Footer year ─────────────────────────────────── */
(function setYear() {
  const el = document.getElementById('year');
  if (el) el.textContent = new Date().getFullYear();
})();

/* ─── Fade-in cards on first load ─────────────────── */
(function initCardReveal() {
  const items = document.querySelectorAll('.project-card');
  if (!items.length) return;

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('fade-in');
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.1 }
  );

  items.forEach(item => observer.observe(item));
})();

/* ─── Blog: fetch latest posts from the WordPress REST API ── */
(function initBlog() {
  const grid = document.getElementById('blogGrid');
  if (!grid) return;

  const API_URL = 'https://blog.imran.link/wp-json/wp/v2/posts?_embed&per_page=3';
  const BLOG_URL   = 'https://blog.imran.link/';
  const TIMEOUT_MS = 8000;

  const viewAll = document.getElementById('blogViewAll');

  // Render a status line and three skeleton placeholder cards while loading
  function renderSkeletons() {
    grid.innerHTML = `
      <div class="col-12 w-100 text-center text-secondary small" role="status">Loading articles…</div>` + Array.from({ length: 3 }, () => `
      <div class="col">
        <div class="card blog-card h-100">
          <div class="blog-skeleton blog-skeleton--thumb"></div>
          <div class="card-body">
            <div class="blog-skeleton blog-skeleton--badge mb-2"></div>
            <div class="blog-skeleton blog-skeleton--title mb-1"></div>
            <div class="blog-skeleton blog-skeleton--title mb-3" style="width:65%"></div>
            <div class="blog-skeleton blog-skeleton--text mb-1"></div>
            <div class="blog-skeleton blog-skeleton--text mb-1"></div>
            <div class="blog-skeleton blog-skeleton--text" style="width:50%"></div>
          </div>
        </div>
      </div>`).join('');
  }

  // Convert an API HTML string to plain text. DOMParser documents are inert:
  // scripts and event handlers in the markup never run.
  function toText(html) {
    return new DOMParser().parseFromString(String(html), 'text/html').body.textContent.trim();
  }

  // Escape plain text for use in HTML content and quoted attributes
  function esc(text) {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return text.replace(/[&<>"']/g, ch => map[ch]);
  }

  // Allow http(s) URLs only
  function safeUrl(url) {
    return /^https?:\/\//i.test(url || '') ? esc(url) : '';
  }

  function formatDate(iso) {
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  }

  function buildCard(post) {
    const title   = esc(toText(post.title?.rendered || '') || 'Untitled');
    const link    = safeUrl(post.link) || BLOG_URL;
    const date    = formatDate(post.date);
    const excerpt = esc(toText(post.excerpt?.rendered || '').slice(0, 115).trimEnd()) + '\u2026';
    const imgSrc  = safeUrl(post._embedded?.['wp:featuredmedia']?.[0]?.source_url);
    const cat     = esc(toText(post._embedded?.['wp:term']?.[0]?.[0]?.name || '') || 'Article');

    const imgHtml = imgSrc
      ? `<img src="${imgSrc}" class="card-img-top blog-thumb" alt="" loading="lazy" />`
      : `<div class="blog-thumb-placeholder d-flex align-items-center justify-content-center">
           <i class="bi bi-file-text fs-1 text-secondary opacity-50"></i>
         </div>`;

    return `
      <div class="col">
        <a href="${link}" target="_blank" rel="noopener noreferrer"
           class="text-decoration-none blog-post-link d-block h-100">
          <div class="card blog-card h-100">
            ${imgHtml}
            <div class="card-body d-flex flex-column">
              <span class="badge rounded-pill badge-blog mb-2 align-self-start">${cat}</span>
              <h3 class="blog-title mb-2">${title}</h3>
              <p class="card-text text-secondary small flex-grow-1 mb-3">${excerpt}</p>
              <div class="d-flex align-items-center justify-content-between mt-auto">
                <span class="blog-date text-secondary">
                  <i class="bi bi-calendar3 me-1"></i>${date}
                </span>
                <span class="blog-read-more small">
                  Read more <i class="bi bi-arrow-right"></i>
                </span>
              </div>
            </div>
          </div>
        </a>
      </div>`;
  }

  // Shown when the request fails, times out or returns no posts
  function renderFallback() {
    grid.innerHTML = `
      <div class="col-12 w-100 text-center py-5 text-secondary" role="status">
        <i class="bi bi-journal-text fs-1 opacity-50 d-block mb-3" aria-hidden="true"></i>
        <p class="mb-3">Articles can't be shown here right now.</p>
        <a href="${BLOG_URL}" target="_blank" rel="noopener" class="btn btn-outline-secondary px-4">Read the blog →</a>
      </div>`;
    if (viewAll) viewAll.classList.add('d-none'); // same destination, avoid a duplicate button
  }

  renderSkeletons();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  fetch(API_URL, { signal: controller.signal })
    .then(res => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then(posts => {
      if (!Array.isArray(posts) || !posts.length) throw new Error('No posts');
      grid.innerHTML = posts.map(buildCard).join('');
    })
    .catch(renderFallback)
    .finally(() => clearTimeout(timer));
})();
