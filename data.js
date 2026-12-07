// JSON loader: সব তথ্য data/ ফোল্ডার থেকে আসে।
// GitHub-এ JSON এডিট করে commit করলেই Vercel-এ নতুন তথ্য দেখাবে।
const DATA_BASE = '';

async function loadJSON(file, fallback) {
  try {
    const res = await fetch(DATA_BASE + file, { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } catch (err) {
    console.warn('JSON লোড ব্যর্থ:', file, err);
    return fallback;
  }
}

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(str) {
  return escapeHTML(str);
}
