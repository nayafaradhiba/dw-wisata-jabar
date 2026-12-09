// Kontrol dashboard: tab, dropdown, dan chip di website mengendalikan dashboard Tableau yang di-embed.
import {
  TABLEAU_URL, FIELD_PERIODE, FIELD_JENIS, PARAM_PERIODE,
} from './config.js';

const root = document.documentElement;

const PERIODE = {
  semua:     { label: 'Semua',       title: 'Seluruh periode', years: '2014 – 2024',
               text: 'Gabungan 11 tahun data kunjungan wisatawan di 27 kabupaten/kota Jawa Barat. Pilih satu periode untuk melihat perbedaannya.' },
  pra:       { label: 'Pra-Pandemi', title: 'Pra-Pandemi', years: '2014 – 2019',
               text: 'Enam tahun sebelum pandemi. Periode ini menjadi pembanding (baseline) untuk menilai penurunan dan pemulihan kunjungan.' },
  pandemi:   { label: 'Pandemi',     title: 'Pandemi', years: '2020 – 2021',
               text: 'Dua tahun ketika pembatasan mobilitas berlaku. Perubahan kunjungan wisatawan paling terasa pada periode ini.' },
  pemulihan: { label: 'Pemulihan',   title: 'Pemulihan', years: '2022 – 2024',
               text: 'Tiga tahun setelah pembatasan dilonggarkan. Gunakan dashboard untuk melihat wilayah dan jenis wisatawan yang pulih lebih cepat.' },
};
const JENIS = {
  semua:       { value: null,          text: 'Semua wisatawan' },
  nusantara:   { value: 'NUSANTARA',   text: 'Wisatawan Nusantara' },
  mancanegara: { value: 'MANCANEGARA', text: 'Wisatawan Mancanegara' },
};

const state = { periode: 'semua', jenis: 'semua', mode: PARAM_PERIODE ? 'sorot' : 'filter' };

const viz = document.getElementById('tableauViz');
const placeholder = document.getElementById('vizPlaceholder');
let ready = false;

// ---------- Tampilan di sisi website ----------
function paint() {
  const p = PERIODE[state.periode];
  root.dataset.period = state.periode === 'semua' ? '' : state.periode;

  document.querySelectorAll('[data-group="jenis"] .kbp-tab')
    .forEach((b) => b.classList.toggle('active', b.dataset.jenis === state.jenis));
  document.querySelectorAll('[data-group="periode"] .chip')
    .forEach((b) => b.classList.toggle('active', b.dataset.period === state.periode));
  const sel = document.getElementById('periodeSelect');
  if (sel) sel.value = state.periode;

  const banner = document.getElementById('bannerText');
  if (banner) banner.textContent = `Data kunjungan wisatawan · ${state.periode === 'semua' ? 'semua periode' : p.title + ' ' + p.years.replace(/ /g, '')}`;
  const st = document.getElementById('statusText');
  if (st) st.textContent = `${p.title} (${p.years}) · ${JENIS[state.jenis].text}`;

  const info = document.getElementById('periodInfo');
  if (info) {
    info.querySelector('[data-f="years"]').textContent = p.years;
    info.querySelector('[data-f="title"]').textContent = p.title;
    info.querySelector('[data-f="text"]').textContent = p.text;
    info.classList.remove('fade-swap'); void info.offsetWidth; info.classList.add('fade-swap');
  }
}

// ---------- Komunikasi dengan Tableau ----------
function getSheets() {
  const active = viz.workbook.activeSheet;
  return active.sheetType === 'dashboard' ? active.worksheets : [active];
}

async function filterAll(field, value) {
  for (const ws of getSheets()) {
    try {
      if (value) await ws.applyFilterAsync(field, [value], 'replace');
      else await ws.clearFilterAsync(field);
    } catch (err) { /* sheet tanpa field ini dilewati */ }
  }
}

async function setParam(value) {
  if (!PARAM_PERIODE) return;
  try { await viz.workbook.changeParameterValueAsync(PARAM_PERIODE, value); }
  catch (err) { console.warn('Parameter tidak ditemukan:', PARAM_PERIODE); }
}

async function apply() {
  paint();
  if (!ready) return;
  const p = PERIODE[state.periode];
  if (state.mode === 'sorot' && PARAM_PERIODE) {
    await setParam(p.label);
    await filterAll(FIELD_PERIODE, null);
  } else {
    await setParam('Semua');
    await filterAll(FIELD_PERIODE, state.periode === 'semua' ? null : p.label);
  }
  await filterAll(FIELD_JENIS, JENIS[state.jenis].value);
}

// ---------- Event ----------
document.querySelectorAll('[data-group="jenis"] .kbp-tab').forEach((b) => {
  b.addEventListener('click', () => { state.jenis = b.dataset.jenis; apply(); });
});
document.querySelectorAll('[data-group="periode"] .chip').forEach((b) => {
  b.addEventListener('click', () => { state.periode = b.dataset.period; apply(); });
});
document.getElementById('periodeSelect')?.addEventListener('change', (e) => {
  state.periode = e.target.value; apply();
});
document.getElementById('resetBtn')?.addEventListener('click', () => {
  state.periode = 'semua'; state.jenis = 'semua'; apply();
});

const modeSwitch = document.getElementById('modeSwitch');
if (modeSwitch) {
  if (!PARAM_PERIODE) { modeSwitch.checked = false; modeSwitch.disabled = true; }
  else modeSwitch.checked = state.mode === 'sorot';
  modeSwitch.addEventListener('change', () => {
    state.mode = modeSwitch.checked ? 'sorot' : 'filter';
    apply();
  });
}

// ---------- Inisialisasi ----------
const fromUrl = new URLSearchParams(location.search).get('periode');
if (fromUrl && PERIODE[fromUrl]) state.periode = fromUrl;
paint();

async function init() {
  if (!TABLEAU_URL) return; // placeholder tetap tampil
  try {
    await import('https://public.tableau.com/javascripts/api/tableau.embedding.3.latest.min.js');
    viz.addEventListener('firstinteractive', () => { ready = true; apply(); });
    viz.setAttribute('src', TABLEAU_URL);
    placeholder?.classList.add('d-none');
    viz.classList.remove('d-none');
  } catch (err) {
    console.error('Gagal memuat Tableau:', err);
    if (placeholder) placeholder.querySelector('[data-f="msg"]').textContent =
      'Dashboard gagal dimuat. Cek koneksi internet atau URL Tableau di js/config.js.';
  }
}
init();
