// Diário de Bordo 
const STORAGE_KEY = 'diario-entries-v1';
let deferredPrompt = null;

// ----- refs de DOM (nomes sem conflito)
const titleInput = document.getElementById('title');
const dateInput = document.getElementById('date');
const descriptionInput = document.getElementById('description');
const formEl = document.getElementById('entry-form');
const listEl = document.getElementById('entries');
const emptyEl = document.getElementById('empty');
const btnInstall = document.getElementById('btn-install');
const btnExport = document.getElementById('btn-export');
const btnClear = document.getElementById('btn-clear');

// ----- storage
const loadEntries = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
};
const saveEntries = (arr) => localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));

// ----- utils
const escapeHtml = (s) => String(s)
  .replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;')
  .replaceAll("'","&#039;");

const formatDate = (iso) => {
  if (!iso) return '';
  const [y,m,d] = iso.split('-').map(Number);
  return new Date(y, m-1, d)
    .toLocaleDateString('pt-BR', { weekday:'short', day:'2-digit', month:'2-digit', year:'numeric' });
};

// ----- render
function render() {
  const data = loadEntries().sort(
    (a,b) => (b.date||'').localeCompare(a.date||'') || (b.createdAt||0) - (a.createdAt||0)
  );

  listEl.innerHTML = '';
  if (!data.length) { emptyEl.hidden = false; return; }
  emptyEl.hidden = true;

  for (const e of data) {
    const li = document.createElement('li');
    li.className = 'entry';
    li.innerHTML = `
      <div>
        <div class="row">
          <h3>${escapeHtml(e.title)}</h3>
          <span class="meta">${escapeHtml(formatDate(e.date))}</span>
        </div>
        <p>${escapeHtml(e.description)}</p>
      </div>
      <div>
        <button class="delete" data-id="${e.id}" aria-label="Remover">Remover</button>
      </div>
    `;
    listEl.appendChild(li);
  }
}

// ----- eventos
formEl.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const titleVal = titleInput.value.trim();
  const descVal  = descriptionInput.value.trim();
  const dateVal  = dateInput.value; // yyyy-mm-dd
  if (!titleVal || !descVal || !dateVal) return;

  const entries = loadEntries();
  entries.push({
    id: crypto.randomUUID(),
    title: titleVal,
    description: descVal,
    date: dateVal,
    createdAt: Date.now()
  });
  saveEntries(entries);
  formEl.reset();
  render();
});

listEl.addEventListener('click', (ev) => {
  const btn = ev.target.closest('.delete');
  if (!btn) return;
  const id = btn.dataset.id;
  const entries = loadEntries().filter(x => x.id !== id);
  saveEntries(entries);
  render();
});

btnExport?.addEventListener('click', () => {
  const blob = new Blob([localStorage.getItem(STORAGE_KEY) ?? '[]'], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'diario-entradas.json';
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
});

btnClear?.addEventListener('click', () => {
  if (confirm('Tem certeza que deseja apagar todas as entradas?')) {
    localStorage.removeItem(STORAGE_KEY);
    render();
  }
});

// ----- instalação
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  btnInstall.hidden = false;
});
btnInstall?.addEventListener('click', async () => {
  if (!deferredPrompt) return;
  await deferredPrompt.prompt();
  deferredPrompt = null;
  btnInstall.hidden = true;
});

// ----- service worker (registro relativo)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('service-worker.js').catch(console.error);
  });
}

// init
render();
console.log('SCRIPT_VERSION', '1.3.0');
