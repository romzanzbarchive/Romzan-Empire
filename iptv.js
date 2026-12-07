// IPTV প্লেয়ার: HLS.js, M3U ইমপোর্ট, ফিল্টার, ফেবারিট, সাম্প্রতিক চ্যানেল
(function () {
  const CATEGORIES = [
    'বাংলাদেশি চ্যানেল', 'ভারতীয় চ্যানেল', 'আন্তর্জাতিক চ্যানেল', 'সংবাদ চ্যানেল',
    'ইসলামিক চ্যানেল', 'খেলাধুলার চ্যানেল', 'বিনোদন চ্যানেল', 'মিউজিক চ্যানেল', 'অন্যান্য'
  ];
  const FAV_KEY = 'romzan_iptv_favorites';
  const RECENT_KEY = 'romzan_iptv_recent';
  const RECENT_MAX = 15;
  const MAX_RETRY = 2;

  const video = document.getElementById('player');
  const el = {
    wrap: document.getElementById('video-wrap'),
    idle: document.getElementById('v-idle'),
    loading: document.getElementById('v-loading'),
    error: document.getElementById('v-error'),
    errorText: document.getElementById('v-error-text'),
    retry: document.getElementById('v-retry'),
    volume: document.getElementById('volume'),
    btnFs: document.getElementById('btn-fs'),
    btnPrev: document.getElementById('btn-prev'),
    btnNext: document.getElementById('btn-next'),
    btnFav: document.getElementById('btn-fav'),
    npLogo: document.getElementById('np-logo'),
    npName: document.getElementById('np-name'),
    npCat: document.getElementById('np-cat'),
    search: document.getElementById('ch-search'),
    country: document.getElementById('country-filter'),
    catFilters: document.getElementById('cat-filters'),
    tabRow: document.getElementById('tab-row'),
    list: document.getElementById('ch-list'),
    m3uFile: document.getElementById('m3u-file'),
    importMsg: document.getElementById('import-msg'),
    btnExport: document.getElementById('btn-export')
  };

  let channels = [];
  let favorites = new Set(readJSON(FAV_KEY, []));
  let recent = readJSON(RECENT_KEY, []);
  let filters = { q: '', cat: '', country: '', tab: 'all' };
  let current = null;
  let hls = null;
  let retryCount = 0;

  // ---------- Storage helpers ----------
  function readJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage বন্ধ থাকলে উপেক্ষা */ }
  }

  // ---------- Data ----------
  function normalize(raw, idx) {
    const url = String(raw.stream_url || '').trim();
    if (!/^https?:\/\//i.test(url)) return null;
    const name = String(raw.name || '').trim();
    if (!name) return null;
    return {
      id: String(raw.id ?? 'ch-' + idx),
      name,
      logo: String(raw.logo || ''),
      category: String(raw.category || 'অন্যান্য'),
      country: String(raw.country || ''),
      stream_url: url
    };
  }

  function addChannels(list) {
    let added = 0;
    list.forEach((item, i) => {
      const ch = normalize(item, i);
      if (ch && !channels.some(c => c.stream_url === ch.stream_url)) {
        channels.push(ch);
        added++;
      }
    });
    return added;
  }

  function parseM3U(text) {
    const out = [];
    let meta = null;
    text.split(/\r?\n/).forEach(line => {
      const l = line.trim();
      if (!l) return;
      if (l.startsWith('#EXTINF')) {
        const attrs = {};
        const re = /([\w-]+)="([^"]*)"/g;
        let m;
        while ((m = re.exec(l))) attrs[m[1].toLowerCase()] = m[2];
        meta = {
          name: l.slice(l.lastIndexOf(',') + 1).trim(),
          logo: attrs['tvg-logo'] || '',
          group: attrs['group-title'] || '',
          country: attrs['tvg-country'] || ''
        };
      } else if (!l.startsWith('#')) {
        if (meta) out.push({ ...meta, stream_url: l });
        meta = null;
      }
    });
    return out;
  }

  function mapCategory(group) {
    const g = (group || '').toLowerCase();
    if (/news|সংবাদ/.test(g)) return 'সংবাদ চ্যানেল';
    if (/sport|খেলা|cricket|football/.test(g)) return 'খেলাধুলার চ্যানেল';
    if (/islam|ইসলাম|quran|religio/.test(g)) return 'ইসলামিক চ্যানেল';
    if (/music|মিউজিক|song/.test(g)) return 'মিউজিক চ্যানেল';
    if (/india|ভারত/.test(g)) return 'ভারতীয় চ্যানেল';
    if (/bangla|bd|বাংলা/.test(g)) return 'বাংলাদেশি চ্যানেল';
    if (/international|world|আন্তর্জাতিক/.test(g)) return 'আন্তর্জাতিক চ্যানেল';
    if (/entertain|movie|drama|বিনোদন/.test(g)) return 'বিনোদন চ্যানেল';
    return 'অন্যান্য';
  }

  // ---------- Playback ----------
  function destroyHls() {
    if (hls) { hls.destroy(); hls = null; }
  }

  function showLoading(on) { el.loading.hidden = !on; }
  function hideIdle() { el.idle.hidden = true; }

  function showError(msg) {
    showLoading(false);
    el.errorText.textContent = msg;
    el.error.hidden = false;
  }
  function hideError() { el.error.hidden = true; }

  function startStream(url) {
    destroyHls();
    video.pause();
    hideError();
    hideIdle();
    showLoading(true);

    if (window.Hls && Hls.isSupported()) {
      hls = new Hls({ enableWorker: true });
      hls.loadSource(url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => { video.play().catch(() => {}); });
      hls.on(Hls.Events.ERROR, (_, data) => {
        if (!data.fatal) return;
        if (retryCount < MAX_RETRY && data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          retryCount++;
          hls.startLoad();
          return;
        }
        if (retryCount < MAX_RETRY && data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          retryCount++;
          hls.recoverMediaError();
          return;
        }
        destroyHls();
        showError(friendlyError());
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = url;
      video.play().catch(() => {});
    } else {
      showError('এই ব্রাউজারে HLS স্ট্রিম চালানো যাচ্ছে না। অন্য ব্রাউজার ব্যবহার করে দেখুন।');
    }
  }

  function friendlyError() {
    return 'এই স্ট্রিম চালু হয়নি। লিংকটি বর্তমানে সচল না থাকতে পারে, অথবা ব্রাউজারের নিরাপত্তা নীতির (CORS বা HTTP/HTTPS) কারণে আটকে গেছে।';
  }

  function play(ch) {
    current = ch;
    retryCount = 0;
    addRecent(ch.id);
    updateNowPlaying();
    startStream(ch.stream_url);
    renderList();
  }

  video.addEventListener('waiting', () => showLoading(true));
  video.addEventListener('playing', () => { showLoading(false); hideError(); });
  video.addEventListener('canplay', () => showLoading(false));
  video.addEventListener('error', () => {
    if (video.currentSrc) showError(friendlyError());
  });

  // ---------- Now playing ----------
  function updateNowPlaying() {
    if (!current) {
      el.npName.textContent = 'কোনো চ্যানেল নির্বাচিত নয়';
      el.npCat.textContent = '';
      el.npLogo.hidden = true;
      el.btnFav.textContent = '☆';
      return;
    }
    el.npName.textContent = current.name;
    el.npCat.textContent = [current.category, current.country].filter(Boolean).join(' · ');
    if (current.logo) {
      el.npLogo.src = current.logo;
      el.npLogo.hidden = false;
      el.npLogo.onerror = () => { el.npLogo.hidden = true; };
    } else {
      el.npLogo.hidden = true;
    }
    const isFav = favorites.has(current.id);
    el.btnFav.textContent = isFav ? '★' : '☆';
    el.btnFav.setAttribute('aria-label', isFav ? 'ফেবারিট থেকে সরান' : 'ফেবারিটে যোগ করুন');
  }

  function addRecent(id) {
    recent = [id, ...recent.filter(x => x !== id)].slice(0, RECENT_MAX);
    writeJSON(RECENT_KEY, recent);
  }

  function toggleFav(id) {
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    writeJSON(FAV_KEY, Array.from(favorites));
    updateNowPlaying();
    renderList();
  }

  // ---------- Filtering & list ----------
  function visibleChannels() {
    let arr = channels;
    if (filters.tab === 'fav') arr = arr.filter(c => favorites.has(c.id));
    if (filters.tab === 'recent') {
      arr = recent.map(id => channels.find(c => c.id === id)).filter(Boolean);
    }
    if (filters.cat) arr = arr.filter(c => c.category === filters.cat);
    if (filters.country) arr = arr.filter(c => c.country === filters.country);
    if (filters.q) {
      const q = filters.q.toLowerCase();
      arr = arr.filter(c => (c.name + ' ' + c.category + ' ' + c.country).toLowerCase().includes(q));
    }
    return arr;
  }

  function renderList() {
    if (!channels.length) {
      el.list.innerHTML = '<p class="muted">এখনও কোনো চ্যানেল যোগ করা হয়নি। M3U ইমপোর্ট করুন, অথবা data/channels.json-এ চ্যানেল যোগ করুন।</p>';
      return;
    }
    const arr = visibleChannels();
    if (!arr.length) {
      el.list.innerHTML = '<p class="muted">এই ফিল্টারে কোনো চ্যানেল পাওয়া যায়নি।</p>';
      return;
    }
    el.list.innerHTML = arr.map(c => {
      const isActive = current && current.id === c.id;
      const isFav = favorites.has(c.id);
      const logo = c.logo
        ? '<img src="' + escapeAttr(c.logo) + '" alt="" loading="lazy" onerror="this.parentElement.textContent=\'📺\'">'
        : '📺';
      return '<div class="ch-row' + (isActive ? ' active' : '') + '" data-id="' + escapeAttr(c.id) + '">' +
        '<div class="ch-logo">' + logo + '</div>' +
        '<div class="ch-meta"><strong>' + escapeHTML(c.name) + '</strong>' +
        '<span class="muted small">' + escapeHTML(c.category) + (c.country ? ' · ' + escapeHTML(c.country) : '') + '</span></div>' +
        '<button class="star' + (isFav ? ' on' : '') + '" data-fav="' + escapeAttr(c.id) + '" aria-label="ফেবারিট">' + (isFav ? '★' : '☆') + '</button>' +
        '</div>';
    }).join('');
  }

  function buildCategoryChips() {
    const all = [''].concat(CATEGORIES);
    el.catFilters.innerHTML = all.map(c =>
      '<button class="chip' + (filters.cat === c ? ' active' : '') + '" data-cat="' + escapeAttr(c) + '">' +
      (c || 'সব ক্যাটাগরি') + '</button>'
    ).join('');
  }

  function populateCountries() {
    const countries = [...new Set(channels.map(c => c.country).filter(Boolean))].sort();
    el.country.innerHTML = '<option value="">সব দেশ</option>' +
      countries.map(c => '<option value="' + escapeAttr(c) + '"' + (filters.country === c ? ' selected' : '') + '>' + escapeHTML(c) + '</option>').join('');
  }

  // ---------- Navigation ----------
  function step(dir) {
    const arr = visibleChannels();
    if (!arr.length) return;
    const idx = current ? arr.findIndex(c => c.id === current.id) : -1;
    let nextIdx;
    if (idx === -1) nextIdx = dir > 0 ? 0 : arr.length - 1;
    else nextIdx = (idx + dir + arr.length) % arr.length;
    play(arr[nextIdx]);
  }

  // ---------- Events ----------
  el.search.addEventListener('input', () => { filters.q = el.search.value.trim(); renderList(); });
  el.country.addEventListener('change', () => { filters.country = el.country.value; renderList(); });

  el.catFilters.addEventListener('click', e => {
    const btn = e.target.closest('[data-cat]');
    if (!btn) return;
    filters.cat = btn.dataset.cat;
    buildCategoryChips();
    renderList();
  });

  el.tabRow.addEventListener('click', e => {
    const btn = e.target.closest('[data-tab]');
    if (!btn) return;
    filters.tab = btn.dataset.tab;
    el.tabRow.querySelectorAll('.chip').forEach(b => b.classList.toggle('active', b === btn));
    renderList();
  });

  el.list.addEventListener('click', e => {
    const star = e.target.closest('[data-fav]');
    if (star) { toggleFav(star.dataset.fav); return; }
    const row = e.target.closest('.ch-row');
    if (!row) return;
    const ch = channels.find(c => c.id === row.dataset.id);
    if (ch) play(ch);
  });

  el.btnPrev.addEventListener('click', () => step(-1));
  el.btnNext.addEventListener('click', () => step(1));
  el.btnFav.addEventListener('click', () => { if (current) toggleFav(current.id); });
  el.retry.addEventListener('click', () => { if (current) { retryCount = 0; startStream(current.stream_url); } });

  el.volume.addEventListener('input', () => {
    video.volume = Number(el.volume.value);
    video.muted = video.volume === 0;
  });

  el.btnFs.addEventListener('click', () => {
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    if (el.wrap.requestFullscreen) {
      el.wrap.requestFullscreen().catch(() => {
        if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
      });
    } else if (video.webkitEnterFullscreen) {
      video.webkitEnterFullscreen();
    }
  });

  el.m3uFile.addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseM3U(text).map(p => ({
        id: 'm3u-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        name: p.name,
        logo: p.logo,
        category: mapCategory(p.group),
        country: p.country,
        stream_url: p.stream_url
      }));
      const added = addChannels(parsed);
      el.importMsg.textContent = parsed.length
        ? added + 'টি নতুন চ্যানেল যোগ হয়েছে।'
        : 'ফাইলে কোনো বৈধ চ্যানেল পাওয়া যায়নি।';
      populateCountries();
      renderList();
    } catch (err) {
      el.importMsg.textContent = 'ফাইল পড়তে সমস্যা হয়েছে।';
    }
    el.m3uFile.value = '';
  });

  el.btnExport.addEventListener('click', () => {
    const out = channels.map(c => ({
      id: c.id, name: c.name, logo: c.logo,
      category: c.category, country: c.country, stream_url: c.stream_url
    }));
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'channels.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  document.addEventListener('keydown', e => {
    if (e.target.closest('input, select, textarea')) return;
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });

  // ---------- Init ----------
  video.volume = Number(el.volume.value);

  (async function init() {
    const base = await loadJSON('channels.json', []);
    channels = [];
    addChannels(Array.isArray(base) ? base : []);
    buildCategoryChips();
    populateCountries();
    updateNowPlaying();
    renderList();
  })();
})();
