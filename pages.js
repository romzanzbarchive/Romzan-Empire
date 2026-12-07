// তথ্য পেজের রেন্ডারার: রুদ্রপাড়া, বাঘড়া, শ্রীনগর, About
// সব তথ্য JSON থেকে আসে। খালি থাকলে কিছুই দেখানো হয় না, কোনো ভুয়া তথ্য বসে না।

function hasValue(v) {
  return v !== undefined && v !== null && String(v).trim() !== '';
}

function safeUrl(u) {
  return /^(https?:\/\/|mailto:|tel:)/i.test(String(u || '')) ? String(u) : '#';
}

function telHref(p) {
  return 'tel:' + String(p).replace(/[^\d+]/g, '');
}

function renderItem(it) {
  const phones = (Array.isArray(it.phone) ? it.phone : [it.phone]).filter(hasValue);
  const phoneText = phones.map(p => '<span class="em-phone">' + escapeHTML(p) + '</span>').join('');
  const calls = phones.map(p =>
    '<a class="call-btn" href="' + escapeAttr(telHref(p)) + '" aria-label="কল করুন">📞</a>'
  ).join('');
  return '<div class="item-row">' +
    '<div class="item-info">' +
      '<strong>' + escapeHTML(it.name || '') + '</strong>' +
      (hasValue(it.role) ? '<span class="role">' + escapeHTML(it.role) + '</span>' : '') +
      phoneText +
      (hasValue(it.address) ? '<span class="muted small">' + escapeHTML(it.address) + '</span>' : '') +
      (hasValue(it.description) ? '<span class="muted small">' + escapeHTML(it.description) + '</span>' : '') +
      (hasValue(it.map) ? '<a class="map-link" href="' + escapeAttr(safeUrl(it.map)) + '" target="_blank" rel="noopener">ম্যাপে দেখুন</a>' : '') +
    '</div>' +
    '<div class="item-actions">' + calls + '</div>' +
  '</div>';
}

function sectionCard(s) {
  const items = (s.items || []).filter(it => it && (hasValue(it.name) || hasValue(it.phone)));
  const body = items.length
    ? items.map(renderItem).join('')
    : '<p class="muted">এই তথ্য এখনও যোগ করা হয়নি।</p>';
  return '<section class="card info-card" id="' + escapeAttr(s.id || '') + '">' +
    '<h2 class="cat-title">' + escapeHTML(s.icon || '') + ' ' + escapeHTML(s.title || '') + '</h2>' +
    body + '</section>';
}

function textCard(title, text) {
  return '<section class="card"><h2 class="cat-title">' + escapeHTML(title) + '</h2>' +
    '<p class="pre">' + escapeHTML(text) + '</p></section>';
}

function infoCard(info) {
  const boxes = (info || []).filter(x => hasValue(x.value)).map(x =>
    '<div class="info-box"><span>' + escapeHTML(x.label || '') + '</span><strong>' + escapeHTML(x.value) + '</strong></div>'
  ).join('');
  return boxes ? '<section class="card"><div class="info-grid">' + boxes + '</div></section>' : '';
}

function galleryCard(gallery) {
  const figs = (gallery || []).filter(g => hasValue(g.src)).map(g =>
    '<figure class="gal-item"><img src="' + escapeAttr(g.src) + '" alt="' + escapeAttr(g.caption || '') + '" loading="lazy" onerror="this.closest(\'figure\').remove()">' +
    '<figcaption class="small muted">' + escapeHTML(g.caption || '') + '</figcaption></figure>'
  ).join('');
  return figs ? '<section class="card"><h2 class="cat-title">🖼️ ছবি গ্যালারি</h2><div class="gallery-grid">' + figs + '</div></section>' : '';
}

function renderPlace(data, containerId) {
  const root = document.getElementById(containerId);
  const parts = [];
  if (hasValue(data.intro)) parts.push(textCard('পরিচিতি', data.intro));
  if (hasValue(data.history)) parts.push(textCard('ইতিহাস', data.history));
  parts.push(infoCard(data.info));
  (data.sections || []).forEach(s => parts.push(sectionCard(s)));
  parts.push(galleryCard(data.gallery));
  const html = parts.filter(Boolean).join('');
  root.innerHTML = html || '<div class="card"><p class="muted">এই পেজের তথ্য এখনও যোগ করা হয়নি। data/ ফোল্ডারের JSON ফাইলে তথ্য যোগ করলে এখানে দেখাবে।</p></div>';
}

function listCard(title, arr) {
  const items = (arr || []).filter(hasValue);
  if (!items.length) return '';
  return '<section class="card"><h2 class="cat-title">' + escapeHTML(title) + '</h2><ul class="bullet-list">' +
    items.map(x => '<li>' + escapeHTML(x) + '</li>').join('') + '</ul></section>';
}

function renderAbout(d) {
  const photoWrap = document.getElementById('about-photo-wrap');
  photoWrap.innerHTML = '<div class="about-photo"><img src="' + escapeAttr(d.photo || 'owner.jpg') +
    '" alt="' + escapeAttr(d.name || '') + '" onerror="this.style.visibility=\'hidden\'"></div>';

  document.getElementById('a-name').textContent = hasValue(d.name) ? d.name : 'আমার পরিচিতি';
  document.getElementById('a-title').textContent = d.title || '';
  document.getElementById('a-intro').textContent = d.intro || '';

  const c = d.contact || {};
  const rows = [];
  if (hasValue(c.phone)) rows.push('<div class="contact-row"><span>ফোন</span><a href="' + escapeAttr(telHref(c.phone)) + '">' + escapeHTML(c.phone) + '</a></div>');
  if (hasValue(c.email)) rows.push('<div class="contact-row"><span>ইমেইল</span><a href="mailto:' + escapeAttr(c.email) + '">' + escapeHTML(c.email) + '</a></div>');
  if (hasValue(c.address)) rows.push('<div class="contact-row"><span>ঠিকানা</span><span>' + escapeHTML(c.address) + '</span></div>');

  const parts = [];
  if (hasValue(d.about)) parts.push(textCard('আমার সম্পর্কে', d.about));
  parts.push(listCard('সামাজিক কার্যক্রম', d.social_work));
  parts.push(listCard('আমার উদ্যোগ', d.initiatives));
  if (rows.length) parts.push('<section class="card"><h2 class="cat-title">যোগাযোগ</h2>' + rows.join('') + '</section>');
  parts.push('<section class="card"><h2 class="cat-title">সোশ্যাল মিডিয়া</h2><a class="card link-card" href="social.html"><span>সব সোশ্যাল লিংক দেখুন</span><span class="arrow">→</span></a></section>');

  document.getElementById('about-sections').innerHTML = parts.filter(Boolean).join('');
}
