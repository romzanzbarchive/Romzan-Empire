// প্রতিটি তথ্য পেজের জন্য JSON লোড ও রেন্ডার
document.addEventListener('DOMContentLoaded', async () => {
  const page = document.body.dataset.jsonPage;
  if (!page) return;
  if (page === 'about.json') {
    renderAbout(await loadJSON('about.json', {}));
    return;
  }
  const data = await loadJSON(page, {});
  if (hasValue(data.name)) {
    const h = document.getElementById('page-title');
    if (h) h.textContent = '🏡 ' + data.name;
  }
  renderPlace(data, 'content');
});
