// ============================================
//  ui.js — Manajemen UI & DOM
// ============================================

const UI = {

  // ── Inisialisasi Dropdown Kota ─────────────
  initCitySelect() {
    const sel = document.getElementById('citySelect');
    CONFIG.CITIES.forEach(city => {
      const opt   = document.createElement('option');
      opt.value   = `${city.lat},${city.lon}`;
      opt.textContent = city.name;
      sel.appendChild(opt);
    });
  },

  // ── Inisialisasi Dropdown Tahun ────────────
  initYearSelect() {
    const sel = document.getElementById('yearSelect');
    for (let y = CONFIG.YEAR_END; y >= CONFIG.YEAR_START; y--) {
      const opt = document.createElement('option');
      opt.value = y;
      opt.textContent = y;
      // Tandai tahun ENSO
      if (CONFIG.ENSO.elnino.includes(y)) opt.textContent += ' (El Nino)';
      if (CONFIG.ENSO.lanina.includes(y)) opt.textContent += ' (La Nina)';
      sel.appendChild(opt);
    }
  },

  // ── Inisialisasi Mode Select ───────────────
  initModeSelect() {
    const modeSelect = document.getElementById('modeSelect');
    const yearGroup  = document.getElementById('yearGroup');

    modeSelect.addEventListener('change', () => {
      const mode = modeSelect.value;
      // Sembunyikan pilihan tahun kalau mode klimatologi
      if (mode === 'climatology') {
        yearGroup.style.opacity = '0.4';
        yearGroup.style.pointerEvents = 'none';
      } else {
        yearGroup.style.opacity = '1';
        yearGroup.style.pointerEvents = 'auto';
      }
    });
  },

  // ── State ──────────────────────────────────
  setState: {
    loading() {
      const el = document.getElementById('loadingState');
      el.classList.remove('hidden');
      el.innerHTML = `
        <div class="loading-icon-wrap"><div class="loading-pulse"></div></div>
        <p class="loading-text">Mengambil data ERA5 dari Open-Meteo...</p>
        <p class="loading-hint">Menghubungi archive-api.open-meteo.com</p>
      `;
      document.getElementById('progressState').classList.add('hidden');
      document.getElementById('errorState').classList.add('hidden');
      document.getElementById('chartWrap').classList.add('hidden');
      document.getElementById('ensoLegend').classList.add('hidden');
      document.getElementById('chartFooter').textContent = '';
      document.getElementById('legendEl').innerHTML = '';
    },

    loadingProgress(text) {
      const el = document.getElementById('loadingState');
      el.classList.remove('hidden');
      el.innerHTML = `
        <div class="loading-icon-wrap"><div class="loading-pulse"></div></div>
        <p class="loading-text">${text}</p>
        <p class="loading-hint">Ini mungkin membutuhkan beberapa detik...</p>
      `;
    },

    ready() {
      document.getElementById('loadingState').classList.add('hidden');
      document.getElementById('progressState').classList.add('hidden');
      document.getElementById('errorState').classList.add('hidden');
      document.getElementById('chartWrap').classList.remove('hidden');
      document.getElementById('chartWrap').classList.add('fade-in');
    },

    error(message) {
      document.getElementById('loadingState').classList.add('hidden');
      document.getElementById('progressState').classList.add('hidden');
      document.getElementById('chartWrap').classList.add('hidden');
      document.getElementById('errorState').classList.remove('hidden');
      document.getElementById('errorMsg').textContent = message;
    },

    idle() {
      const el = document.getElementById('loadingState');
      el.classList.remove('hidden');
      el.innerHTML = `
        <div class="loading-icon-wrap"><div class="loading-pulse"></div></div>
        <p class="loading-text">Klik <strong>Ambil Data ERA5</strong> untuk memuat data iklim</p>
        <p class="loading-hint">Sumber: ERA5 Reanalisis via Open-Meteo Archive API</p>
      `;
      document.getElementById('errorState').classList.add('hidden');
      document.getElementById('chartWrap').classList.add('hidden');
    }
  },

  // ── Metric Cards ───────────────────────────
  updateMetrics(stats, unit) {
    const fmt     = val => val !== null ? `${val}` : '—';
    const setCard = (id, unitId, val, u) => {
      document.getElementById(id).textContent     = fmt(val);
      document.getElementById(unitId).textContent = val !== null ? u : '';
    };

    setCard('mAvg',   'mUnitAvg',   stats.avg,   unit);
    setCard('mMax',   'mUnitMax',   stats.max,   unit);
    setCard('mMin',   'mUnitMin',   stats.min,   unit);
    setCard('mTotal', 'mUnitTotal', stats.total, unit);

    document.querySelectorAll('.metric-card').forEach(card => {
      card.classList.remove('has-data', 'fade-in');
      void card.offsetWidth;
      card.classList.add('has-data', 'fade-in');
    });
  },

  resetMetrics() {
    ['mAvg','mMax','mMin','mTotal'].forEach(id => {
      document.getElementById(id).textContent = '—';
    });
    ['mUnitAvg','mUnitMax','mUnitMin','mUnitTotal'].forEach(id => {
      document.getElementById(id).textContent = '';
    });
  },

    //   Cara membaca
    showModeInfo(mode, year) {
  const card  = document.getElementById('modeInfoCard');
  const label = document.getElementById('modeInfoLabel');
  const text  = document.getElementById('modeInfoText');

  const info = {
    single: {
      label: 'Cara Membaca — Tahun Spesifik',
      text:  `Grafik menampilkan rata-rata bulanan untuk tahun ${year}. `+
             `Gunakan untuk melihat pola musiman dalam satu tahun — misalnya `+
             `puncak curah hujan atau bulan terpanas. Bandingkan tahun El Nino `+
             `(2015, 2023) dengan tahun normal untuk melihat perbedaannya.`
    },
    climatology: {
      label: 'Cara Membaca — Klimatologi',
      text:  `Grafik menampilkan rata-rata bulanan dari ${CONFIG.CLIM_START}–`+
             `${CONFIG.CLIM_END} (${CONFIG.CLIM_END - CONFIG.CLIM_START + 1} tahun data). `+
             `Ini adalah kondisi normal iklim — nilai yang diharapkan terjadi `+
             `di bulan tersebut secara rata-rata. Berguna sebagai baseline untuk `+
             `memahami apakah kondisi tahun tertentu lebih ekstrem dari biasanya.`
    },
    anomaly: {
      label: 'Cara Membaca — Anomali',
      text:  `Grafik menampilkan selisih antara tahun ${year} dengan baseline `+
             `klimatologi ${CONFIG.CLIM_START}–${CONFIG.CLIM_END}. `+
             `Bar merah berarti nilai di atas normal, bar biru berarti di bawah normal. `+
             `Semakin tinggi bar, semakin jauh menyimpang dari kondisi rata-rata.`
    }
  };

    const selected = info[mode] || info.single;
    label.textContent = selected.label;
    text.textContent  = selected.text;
    card.classList.remove('hidden');
},

    // ========

  // ── Chart Header ───────────────────────────
  updateChartHeader(varDef, cityName, yearLabel) {
    document.getElementById('chartTitle').textContent =
      `${varDef.label} — ${cityName} (${yearLabel})`;
    document.getElementById('chartSub').textContent =
      varDef.description + ' · ERA5 Reanalisis';
  },

  // ── Chart Footer ───────────────────────────
  updateChartFooter(lat, lon, yearLabel) {
    document.getElementById('chartFooter').textContent =
      `Sumber: ERA5 via Open-Meteo · ` +
      `Koordinat: ${parseFloat(lat).toFixed(2)}°, ${parseFloat(lon).toFixed(2)}° · ` +
      `Periode: ${yearLabel} · Model: ERA5`;
  },

  // ── Button ─────────────────────────────────
  setButtonLoading(isLoading) {
    const btn     = document.getElementById('fetchBtn');
    const text    = document.getElementById('btnText');
    const spinner = document.getElementById('btnSpinner');

    btn.disabled = isLoading;
    if (isLoading) {
      text.textContent = 'Mengambil data...';
      spinner.classList.remove('hidden');
    } else {
      text.textContent = 'Ambil Data ERA5';
      spinner.classList.add('hidden');
    }
  },

  // ── Variable Chips ─────────────────────────
  initVarChips() {
    const chips     = document.querySelectorAll('.var-chip:not(.disabled)');
    const varSelect = document.getElementById('varSelect');

    chips.forEach(chip => {
      chip.addEventListener('click', () => {
        chips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        if (chip.dataset.var) varSelect.value = chip.dataset.var;
      });
    });

    varSelect.addEventListener('change', () => {
      const val = varSelect.value;
      chips.forEach(c => {
        c.classList.toggle('active', c.dataset.var === val);
      });
    });
  },

  // ── ENSO toggle ────────────────────────────
  toggleEnso(type, btn) {
    btn.classList.toggle('active');
    // Re-render chart kalau ada data aktif
    if (typeof ChartManager !== 'undefined') {
      ChartManager.updateEnsoAnnotations();
    }
  },

  // ── Helper: ambil nilai form ───────────────
  getFormValues() {
    const cityVal    = document.getElementById('citySelect').value;
    const [lat, lon] = cityVal.split(',').map(Number);
    const sel        = document.getElementById('citySelect');
    const cityName   = sel.options[sel.selectedIndex].text
                         .replace(' (El Nino)', '')
                         .replace(' (La Nina)', '');

    const varKey = document.getElementById('varSelect').value;
    const year   = document.getElementById('yearSelect').value;
    const mode   = document.getElementById('modeSelect').value;

    return { lat, lon, cityName, varKey, year, mode };
  }

};