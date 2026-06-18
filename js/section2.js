// ============================================
//  section2.js — Distribusi Spasial ERA5
//  Fetch multi-titik + render Leaflet map
// ============================================

// Tambahan titik grid untuk coverage lebih merata
const EXTRA_POINTS = [
  { name: 'Palangkaraya, Kalimantan Tengah', lat: -2.21,  lon: 113.92 },
  { name: 'Tarakan, Kalimantan Utara',       lat:  3.30,  lon: 117.63 },
  { name: 'Kendari, Sulawesi Tenggara',      lat: -3.97,  lon: 122.51 },
  { name: 'Merauke, Papua Selatan',          lat: -8.49,  lon: 140.40 },
  { name: 'Manokwari, Papua Barat',          lat: -0.86,  lon: 134.08 },
];

// Gabungkan semua titik
const ALL_POINTS = [...CONFIG.CITIES, ...EXTRA_POINTS];

// State global
let leafletMap   = null;
let markerLayer  = null;
let currentData  = null;

// ── Inisialisasi ────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  _populateYearSelect();
});

function _populateYearSelect() {
  const sel = document.getElementById('yearSelect');
  for (let y = CONFIG.YEAR_END; y >= CONFIG.YEAR_START; y--) {
    const opt = document.createElement('option');
    opt.value = y;
    opt.textContent = y;
    if (y === 2023) opt.selected = true;
    sel.appendChild(opt);
  }
}

// ── Main fetch function ─────────────────────
async function fetchSpatialData() {
  const varKey = document.getElementById('varSelect').value;
  const year   = document.getElementById('yearSelect').value;
  const varDef = CONFIG.VARIABLES[varKey];

  _setLoading(true);
  _hideAll();
  document.getElementById('progressWrap').classList.remove('hidden');

  const results = [];
  const total   = ALL_POINTS.length;

  // Batch fetch: 5 titik per batch supaya tidak kena rate limit
  const BATCH_SIZE = 5;
  for (let i = 0; i < total; i += BATCH_SIZE) {
    const batch = ALL_POINTS.slice(i, i + BATCH_SIZE);

    const batchResults = await Promise.all(
      batch.map(city => _fetchOnePoint(city, varKey, year))
    );

    results.push(...batchResults);

    // Update progress bar
    const done    = Math.min(i + BATCH_SIZE, total);
    const percent = Math.round((done / total) * 100);
    document.getElementById('progressFill').style.width  = percent + '%';
    document.getElementById('progressLabel').textContent =
      `Mengambil data titik ${done} dari ${total}...`;

    // Jeda kecil antar batch
    if (i + BATCH_SIZE < total) {
      await _sleep(300);
    }
  }

  // Filter titik yang gagal
  const validResults = results.filter(r => r.value !== null);

  if (validResults.length === 0) {
    _showError('Gagal mengambil data. Periksa koneksi internet dan coba lagi.');
    _setLoading(false);
    return;
  }

  currentData = validResults;

  // Render
  _updateStats(validResults, varDef);
  _renderMap(validResults, varDef, year);
  _updateHeader(varDef, year);

  document.getElementById('progressWrap').classList.add('hidden');
  _setLoading(false);
}

// ── Fetch satu titik ────────────────────────
async function _fetchOnePoint(city, varKey, year) {
  const varDef = CONFIG.VARIABLES[varKey];

  // Untuk suhu, ambil rata-rata max dan min
  const apiKey = varKey === 'temp'
    ? 'temperature_2m_max,temperature_2m_min'
    : varDef.apiKeys[0];

  const params = new URLSearchParams({
    latitude:   city.lat,
    longitude:  city.lon,
    start_date: `${year}-01-01`,
    end_date:   `${year}-12-31`,
    daily:      apiKey,
    timezone:   CONFIG.TIMEZONE,
    models:     CONFIG.MODEL
  });

  try {
    const res  = await fetch(`${CONFIG.API_BASE_URL}?${params}`);
    const data = await res.json();

    if (data.error) throw new Error(data.reason);

    const value = _computeAnnualValue(data.daily, varKey, varDef);

    return { city, value };
  } catch (e) {
    console.warn(`[Section2] Gagal fetch ${city.name}:`, e.message);
    return { city, value: null };
  }
}

// ── Hitung nilai tahunan dari data harian ───
function _computeAnnualValue(daily, varKey, varDef) {
  if (varKey === 'temp') {
    // Rata-rata dari (max + min) / 2 per hari
    const maxArr = daily['temperature_2m_max'] || [];
    const minArr = daily['temperature_2m_min'] || [];
    const means  = maxArr.map((v, i) => {
      const mn = minArr[i];
      return (v !== null && mn !== null) ? (v + mn) / 2 : null;
    }).filter(v => v !== null);

    if (means.length === 0) return null;
    return parseFloat((means.reduce((a, b) => a + b, 0) / means.length).toFixed(1));

  } else if (varDef.isAccumulative) {
    // Total akumulasi tahunan
    const arr = daily[varDef.apiKeys[0]] || [];
    const sum = arr.filter(v => v !== null).reduce((a, b) => a + b, 0);
    return parseFloat(sum.toFixed(1));

  } else {
    // Rata-rata tahunan
    const arr    = daily[varDef.apiKeys[0]] || [];
    const valid  = arr.filter(v => v !== null);
    if (valid.length === 0) return null;
    return parseFloat((valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(1));
  }
}

// ── Render Leaflet map ──────────────────────
function _renderMap(results, varDef, year) {
  const mapWrap = document.getElementById('mapWrap');
  mapWrap.classList.remove('hidden');

  // Init map kalau belum ada
  if (!leafletMap) {
    leafletMap = L.map('leafletMap', {
      center:    [-2.5, 118],
      zoom:      5,
      zoomControl: true,
      scrollWheelZoom: true
    });

    // Tile layer CartoDB Positron — bersih, cocok untuk data viz
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>',
      subdomains:  'abcd',
      maxZoom:     19
    }).addTo(leafletMap);
  }

  // Hapus marker lama
  if (markerLayer) {
    markerLayer.clearLayers();
  } else {
    markerLayer = L.layerGroup().addTo(leafletMap);
  }

  // Hitung min/max untuk normalisasi warna
  const values = results.map(r => r.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);

  // Update legend
  _updateLegend(minVal, maxVal, varDef);

  // Tambah marker per titik
  results.forEach((result, idx) => {
    const { city, value } = result;
    const norm  = maxVal === minVal ? 0.5 : (value - minVal) / (maxVal - minVal);
    const color = _valueToColor(norm, varDef.key || 'default');
    const rank  = _getRank(results, value);

    const marker = L.circleMarker([city.lat, city.lon], {
      radius:      10 + norm * 8,  // ukuran ikut nilai
      fillColor:   color,
      color:       '#ffffff',
      weight:      2,
      opacity:     1,
      fillOpacity: 0.85
    });

    // Popup
    const unit = varDef.unit;
    marker.bindPopup(`
      <div class="map-popup">
        <div class="map-popup-city">${city.name}</div>
        <div class="map-popup-value">${value}</div>
        <div class="map-popup-unit">${unit}</div>
        <div class="map-popup-rank">Peringkat ${rank} dari ${results.length} titik</div>
      </div>
    `, { maxWidth: 200 });

    marker.on('mouseover', function() { this.openPopup(); });
    marker.addTo(markerLayer);
  });

  // Paksa Leaflet re-render setelah container visible
  setTimeout(() => { leafletMap.invalidateSize(); }, 100);
}

// ── Warna berdasarkan nilai ternormalisasi ──
function _valueToColor(norm, varKey) {
  // Skema warna: biru (rendah) → kuning → merah (tinggi)
  // Sesuai konvensi meteorologi umum
  const r = Math.round(norm < 0.5
    ? norm * 2 * (255 - 50) + 50
    : 255);
  const g = Math.round(norm < 0.5
    ? 100 + norm * 2 * (180 - 100)
    : 180 - (norm - 0.5) * 2 * 160);
  const b = Math.round(norm < 0.5
    ? 200 - norm * 2 * 170
    : 30);

  return `rgb(${r},${Math.max(0,g)},${Math.max(0,b)})`;
}

// ── Update legend gradien ───────────────────
function _updateLegend(minVal, maxVal, varDef) {
  const legend = document.getElementById('colorLegend');
  legend.classList.remove('hidden');

  // Gradien CSS dari biru ke merah
  document.getElementById('legendGradient').style.background =
    'linear-gradient(to right, rgb(50,100,200), rgb(255,180,30), rgb(255,20,30))';

  document.getElementById('legendMin').textContent = `${minVal} ${varDef.unit}`;
  document.getElementById('legendMid').textContent =
    `${parseFloat(((minVal + maxVal) / 2).toFixed(1))} ${varDef.unit}`;
  document.getElementById('legendMax').textContent = `${maxVal} ${varDef.unit}`;

  const caption = document.getElementById('legendCaption');
  if (caption) caption.textContent = varDef.label;
}

// ── Update stats cards ──────────────────────
function _updateStats(results, varDef) {
  const values  = results.map(r => r.value);
  const maxVal  = Math.max(...values);
  const minVal  = Math.min(...values);
  const avg     = values.reduce((a, b) => a + b, 0) / values.length;
  const range   = parseFloat((maxVal - minVal).toFixed(1));

  const maxCity = results.find(r => r.value === maxVal).city.name;
  const minCity = results.find(r => r.value === minVal).city.name;

  document.getElementById('mMax').textContent      = maxVal;
  document.getElementById('mUnitMax').textContent  = varDef.unit;
  document.getElementById('mLocMax').textContent   = maxCity;

  document.getElementById('mMin').textContent      = minVal;
  document.getElementById('mUnitMin').textContent  = varDef.unit;
  document.getElementById('mLocMin').textContent   = minCity;

  document.getElementById('mAvg').textContent      = parseFloat(avg.toFixed(1));
  document.getElementById('mUnitAvg').textContent  = varDef.unit;

  document.getElementById('mRange').textContent    = range;
  document.getElementById('mUnitRange').textContent = varDef.unit;

  // Animasi fade
  document.querySelectorAll('.metric-card').forEach(card => {
    card.classList.remove('has-data');
    void card.offsetWidth;
    card.classList.add('has-data');
  });
}

// ── Update header chart ─────────────────────
function _updateHeader(varDef, year) {
  document.getElementById('mapTitle').textContent =
    `${varDef.label} — Indonesia (${year})`;
  document.getElementById('mapSub').textContent =
    `${varDef.description} · ERA5 Reanalisis · ${ALL_POINTS.length} titik grid`;
  document.getElementById('mapFooter').textContent =
    `Sumber: ERA5 Reanalisis via Open-Meteo Archive API · ${ALL_POINTS.length} titik grid · Tahun: ${year}`;
}

// ── Hitung peringkat nilai ──────────────────
function _getRank(results, value) {
  const sorted = [...results].sort((a, b) => b.value - a.value);
  return sorted.findIndex(r => r.value === value) + 1;
}

// ── UI helpers ──────────────────────────────
function _setLoading(isLoading) {
  const btn     = document.getElementById('fetchBtn');
  const text    = document.getElementById('btnText');
  const spinner = document.getElementById('btnSpinner');

  btn.disabled = isLoading;
  if (isLoading) {
    text.textContent = 'Mengambil data...';
    spinner.classList.remove('hidden');
  } else {
    text.textContent = 'Tampilkan Peta';
    spinner.classList.add('hidden');
  }
}

function _hideAll() {
  document.getElementById('mapIdle').classList.add('hidden');
  document.getElementById('mapError').classList.add('hidden');
  document.getElementById('mapWrap').classList.add('hidden');
  document.getElementById('colorLegend').classList.add('hidden');
}

function _showError(msg) {
  document.getElementById('mapError').classList.remove('hidden');
  document.getElementById('errorMsg').textContent = msg;
  document.getElementById('progressWrap').classList.add('hidden');
}

function _sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}