// Shared layout: header, drawer menu, bottom nav, footer, search, back-to-top
const SITE_PAGES = [
  { href: 'index.html', title: 'হোম', keywords: 'home হোমপেজ' },
  { href: 'iptv.html', title: 'লাইভ টিভি (IPTV)', keywords: 'tv টিভি চ্যানেল iptv' },
  { href: 'emergency.html', title: 'জরুরি সেবা', keywords: '999 থানা অ্যাম্বুলেন্স হাসপাতাল ফায়ার রক্ত' },
  { href: 'rudrapara.html', title: 'রুদ্রপাড়া গ্রাম', keywords: 'গ্রাম মসজিদ বাজার' },
  { href: 'baghra.html', title: 'বাঘড়া ইউনিয়ন', keywords: 'ইউনিয়ন চেয়ারম্যান মেম্বার' },
  { href: 'sreenagar.html', title: 'শ্রীনগর উপজেলা', keywords: 'উপজেলা শ্রীনগর' },
  { href: 'about.html', title: 'আমার পরিচিতি', keywords: 'about পরিচিতি' },
  { href: 'social.html', title: 'সোশ্যাল মিডিয়া', keywords: 'facebook youtube whatsapp' },
  { href: 'privacy.html', title: 'প্রাইভেসি পলিসি', keywords: 'privacy' }
];

function svg(inner) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true">' + inner + '</svg>';
}

const ICONS = {
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
  home: svg('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>'),
  tv: svg('<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M8 3l4 4 4-4"/>'),
  siren: svg('<path d="M6 16v-5a6 6 0 0112 0v5"/><rect x="4" y="16" width="16" height="3" rx="1"/>'),
  share: svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>'),
  more: svg('<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>')
};

const NAV_ITEMS = [
  { href: 'index.html', label: 'হোম', icon: ICONS.home },
  { href: 'iptv.html', label: 'টিভি', icon: ICONS.tv },
  { href: 'emergency.html', label: 'সেবা', icon: ICONS.siren },
  { href: 'social.html', label: 'সোশ্যাল', icon: ICONS.share },
  { href: '#menu', label: 'মেনু', icon: ICONS.menu, isMenu: true }
];

function currentPage() {
  return location.pathname.split('/').pop() || 'index.html';
}

function renderHeader() {
  const el = document.getElementById('site-header');
  if (!el) return;
  el.innerHTML = `
    <header class="site-header">
      <div class="header-inner">
        <button class="icon-btn" id="menu-toggle" aria-label="মেনু খুলুন" aria-expanded="false">${ICONS.menu}</button>
        <a class="brand" href="index.html">
          <span class="brand-crown">👑</span>
          <span class="brand-name">ROMZAN EMPIRE</span>
        </a>
        <button class="icon-btn" id="search-toggle" aria-label="খুঁজুন">${ICONS.search}</button>
      </div>
      <div class="search-panel" id="search-panel" hidden>
        <input type="search" id="site-search" placeholder="পাতা বা বিষয় খুঁজুন..." autocomplete="off">
        <ul id="search-results" class="search-results"></ul>
      </div>
    </header>
    <nav class="drawer" id="drawer" aria-hidden="true">
      <ul>
        ${SITE_PAGES.map(p => `<li><a href="${p.href}" class="${currentPage() === p.href ? 'active' : ''}">${p.title}</a></li>`).join('')}
      </ul>
    </nav>
    <div class="drawer-backdrop" id="drawer-backdrop" hidden></div>
  `;
}

function renderBottomNav() {
  const el = document.getElementById('site-bottomnav');
  if (!el) return;
  el.innerHTML = `
    <nav class="bottom-nav" aria-label="মোবাইল নেভিগেশন">
      ${NAV_ITEMS.map(n => `
        <a href="${n.href}" data-menu="${n.isMenu ? '1' : ''}" class="${!n.isMenu && currentPage() === n.href ? 'active' : ''}">
          <span class="bn-icon">${n.icon}</span>
          <span class="bn-label">${n.label}</span>
        </a>`).join('')}
    </nav>
  `;
}

function renderFooter() {
  const el = document.getElementById('site-footer');
  if (!el) return;
  el.innerHTML = `
    <footer class="site-footer">
      <div class="footer-brand">👑 ROMZAN EMPIRE</div>
      <p>আপনার এলাকার তথ্য, জরুরি সেবা ও ডিজিটাল বিনোদনের এক ঠিকানা।</p>
      <div class="footer-links">
        <a href="about.html">আমার পরিচিতি</a>
        <a href="social.html">সোশ্যাল মিডিয়া</a>
        <a href="privacy.html">প্রাইভেসি পলিসি</a>
      </div>
      <p class="muted small">Owner: MD ROMJAN BEPARI · © ${new Date().getFullYear()}</p>
    </footer>
  `;
}

function setupInteractions() {
  const toggle = document.getElementById('menu-toggle');
  const drawer = document.getElementById('drawer');
  const backdrop = document.getElementById('drawer-backdrop');

  function openMenu(open) {
    drawer.classList.toggle('open', open);
    backdrop.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    drawer.setAttribute('aria-hidden', String(!open));
  }

  if (toggle) toggle.addEventListener('click', () => openMenu(!drawer.classList.contains('open')));
  if (backdrop) backdrop.addEventListener('click', () => openMenu(false));

  document.querySelectorAll('[data-menu="1"]').forEach(a => {
    a.addEventListener('click', e => { e.preventDefault(); openMenu(true); });
  });

  const sToggle = document.getElementById('search-toggle');
  const sPanel = document.getElementById('search-panel');
  const sInput = document.getElementById('site-search');
  const sResults = document.getElementById('search-results');

  if (sToggle) sToggle.addEventListener('click', () => {
    sPanel.hidden = !sPanel.hidden;
    if (!sPanel.hidden) sInput.focus();
  });

  if (sInput) sInput.addEventListener('input', () => {
    const q = sInput.value.trim().toLowerCase();
    if (!q) { sResults.innerHTML = ''; return; }
    const hits = SITE_PAGES.filter(p =>
      (p.title + ' ' + p.keywords).toLowerCase().includes(q)
    );
    sResults.innerHTML = hits.length
      ? hits.map(p => `<li><a href="${p.href}">${p.title}</a></li>`).join('')
      : '<li class="muted">কিছু পাওয়া যায়নি</li>';
  });

  const top = document.getElementById('back-to-top');
  if (top) {
    window.addEventListener('scroll', () => {
      top.classList.toggle('show', window.scrollY > 400);
    }, { passive: true });
    top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }
}

document.addEventListener('DOMContentLoaded', () => {
  renderHeader();
  renderBottomNav();
  renderFooter();
  setupInteractions();
});
