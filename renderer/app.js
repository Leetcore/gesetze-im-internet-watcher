const SOURCE_URL = 'https://www.gesetze-im-internet.de/volltextsuche.html';
const browser = document.querySelector('#lawBrowser');
const saveButton = document.querySelector('#saveButton');
const addressText = document.querySelector('#addressText');
const offlineHint = document.querySelector('#offlineHint');
const watchItems = document.querySelector('#watchItems');
const emptyWatch = document.querySelector('#emptyWatch');
const toast = document.querySelector('#toast');
let currentUrl = SOURCE_URL;
let watchlist = JSON.parse(localStorage.getItem('rechtsblick-watchlist') || '[]');

window.desktop?.onOpenLawUrl((url) => { if (url) browser.src = url; });

function showToast(message) { toast.textContent = message; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2600); }
function persist() { localStorage.setItem('rechtsblick-watchlist', JSON.stringify(watchlist)); renderWatchlist(); }
function formatDate(value) { return new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(value)); }
function escapeHtml(value) { return String(value).replace(/[&<>'"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c])); }
function buildDiff(before, after) { const oldLines = before.split(/\r?\n/).filter(Boolean); const newLines = after.split(/\r?\n/).filter(Boolean); const output = []; newLines.forEach((line, index) => { if (oldLines[index] !== line) output.push(`+ ${line}`); }); oldLines.slice(newLines.length).forEach((line) => output.push(`− ${line}`)); return output.slice(0, 8).join('\\n') || 'Keine Textänderung erkannt.'; }

function renderWatchlist() {
  document.querySelector('#watchCount').textContent = watchlist.length;
  document.querySelector('#panelCount').textContent = watchlist.length;
  emptyWatch.style.display = watchlist.length ? 'none' : 'block';
  watchItems.innerHTML = watchlist.map((item, index) => `<article class="watch-card" data-index="${index}" style="min-width:0;overflow:hidden"><h4 style="overflow-wrap:anywhere;word-break:break-word">${escapeHtml(item.title || 'Gesetzesartikel')}</h4><div class="url" style="white-space:normal;overflow-wrap:anywhere;word-break:break-word">${escapeHtml(item.url.replace(/^https?:\/\//, ''))}</div><div class="watch-meta"><span>Stand ${formatDate(item.savedAt)}</span><span class="${item.changed ? 'changed' : 'current'}">${item.changed ? '● geändert' : '● aktuell'}</span></div><div style="margin-top:12px;padding:9px;background:#f7f9fc;border-radius:6px;color:#66758b;font-size:10px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;max-height:76px;overflow:hidden">${escapeHtml((item.text || '').slice(0, 280))}${item.text?.length > 280 ? ' …' : ''}</div>${item.changed ? `<div style="margin-top:7px;padding:9px;background:#fff8ef;border:1px solid #f5e5d1;border-radius:6px;color:#986838;font-size:10px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;max-height:88px;overflow:hidden"><b style="display:block;color:#b56f2b;font-size:9px;text-transform:uppercase;letter-spacing:.8px;margin-bottom:4px">Diff zur aktuellen Fassung</b>${escapeHtml(item.diff || 'Änderung erkannt – Artikel öffnen, um den Abgleich zu aktualisieren.')}</div>` : ''}</article>`).join('');
  watchItems.querySelectorAll('.watch-card').forEach((card) => card.addEventListener('click', () => openSaved(Number(card.dataset.index))));
}

function articleFromPage() {
  return browser.executeJavaScript(`(() => { const main = document.querySelector('main, article, #content, .content, body'); const text = (main?.innerText || document.body.innerText || '').replace(/\\n{3,}/g, '\\n\\n').trim(); return { title: document.title.replace(/\\s*[|–-].*$/, '').trim(), text, url: location.href }; })()`);
}

function keepResultLinksInCurrentView() {
  return browser.executeJavaScript(`(() => {
    const normalize = (root) => root.querySelectorAll?.('a[target="_blank"], a[target="_parent"], a[target="_top"]').forEach((link) => link.setAttribute('target', '_self'));
    normalize(document);
    if (!window.__rechtsblickLinkGuard) {
      window.__rechtsblickLinkGuard = new MutationObserver((mutations) => mutations.forEach((mutation) => mutation.addedNodes.forEach((node) => { if (node.nodeType === 1) normalize(node); })));
      window.__rechtsblickLinkGuard.observe(document.documentElement, { childList: true, subtree: true });
    }
    return true;
  })()`);
}

async function openSaved(index) {
  const item = watchlist[index];
  if (!item) return;
  browser.src = item.url;
  document.querySelector('#pageTitle').textContent = item.title || 'Gesetzesartikel';
  showToast('Artikel geöffnet · aktuelle Fassung wird geprüft …');
  setTimeout(async () => { try { const current = await articleFromPage(); if (current.text && current.text !== item.text) { item.changed = true; item.currentText = current.text; item.diff = buildDiff(item.text, current.text); persist(); } } catch (_) {} }, 2200);
}

browser.addEventListener('did-start-loading', () => { offlineHint.style.display = 'flex'; saveButton.disabled = true; });
browser.addEventListener('did-stop-loading', async () => { offlineHint.style.display = 'none'; currentUrl = browser.getURL(); addressText.textContent = currentUrl.replace(/^https?:\/\//, ''); saveButton.disabled = currentUrl.includes('volltextsuche.html'); try { await keepResultLinksInCurrentView(); } catch (_) {} });
browser.addEventListener('did-navigate', () => { currentUrl = browser.getURL(); addressText.textContent = currentUrl.replace(/^https?:\/\//, ''); saveButton.disabled = currentUrl.includes('volltextsuche.html'); });
browser.addEventListener('did-fail-load', () => { offlineHint.querySelector('strong').textContent = 'Die amtliche Seite ist nicht erreichbar'; offlineHint.querySelector('span').textContent = 'Prüfe deine Verbindung und lade die Seite erneut.'; offlineHint.style.display = 'flex'; });
browser.addEventListener('new-window', (event) => { event.preventDefault(); if (event.url) browser.src = event.url; });

saveButton.addEventListener('click', async () => {
  if (saveButton.disabled) return;
  try {
    const article = await articleFromPage();
    if (!article.text || article.text.length < 60) throw new Error('Kein Artikeltext');
    if (watchlist.some((item) => item.url === article.url)) { showToast('Dieser Artikel ist bereits auf deiner Watchlist.'); return; }
    watchlist.unshift({ title: article.title || 'Gesetzesartikel', url: article.url, text: article.text, savedAt: new Date().toISOString(), changed: false });
    persist(); showToast('Artikel auf die Watchlist gesetzt.');
  } catch (_) { showToast('Der Artikeltext konnte nicht gelesen werden.'); }
});
document.querySelector('#backButton').addEventListener('click', () => browser.goBack());
document.querySelector('#forwardButton').addEventListener('click', () => browser.goForward());
document.querySelector('#reloadButton').addEventListener('click', () => browser.reload());
document.querySelector('#closePanel').addEventListener('click', () => document.querySelector('#watchPanel').classList.remove('open'));
document.querySelectorAll('.nav-item').forEach((button) => button.addEventListener('click', () => { document.querySelectorAll('.nav-item').forEach((x) => x.classList.remove('active')); button.classList.add('active'); if (button.dataset.view === 'watchlist') document.querySelector('#watchPanel').classList.add('open'); else browser.src = SOURCE_URL; }));
document.querySelector('#aboutButton').addEventListener('click', () => showToast('Rechtsblick speichert Versionen ausschließlich lokal auf diesem Gerät.'));
document.addEventListener('keydown', (event) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); browser.focus(); } });
renderWatchlist();
