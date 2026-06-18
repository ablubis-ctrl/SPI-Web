// ============================================
//  main.js — Entry Point & Orkestrasi
// ============================================

async function fetchClimateData() {
  const { lat, lon, cityName, varKey, year, mode } = UI.getFormValues();

  UI.setButtonLoading(true);
  UI.setState.loading();
  UI.resetMetrics();

  try {

    if (mode === 'climatology') {
      // ── Mode Klimatologi: rata-rata 30 tahun ──
      const climData = await API.fetchClimatology(lat, lon, varKey);

      UI.setState.ready();
      UI.showModeInfo(mode, year);
      UI.updateChartHeader(
        CONFIG.VARIABLES[varKey],
        cityName,
        `Klimatologi ${CONFIG.CLIM_START}–${CONFIG.CLIM_END}`
      );
      UI.updateChartFooter(lat, lon, `${CONFIG.CLIM_START}–${CONFIG.CLIM_END}`);

      // Buat processedData yang kompatibel dengan ChartManager
      const allVals = climData.climatologyValues.flat().filter(v => v !== null);
      const stats   = API._calcStats(allVals, varKey);
      UI.updateMetrics(stats, CONFIG.VARIABLES[varKey].unit);

      ChartManager.renderClimatology(climData, cityName);

    } else if (mode === 'anomaly') {
      // ── Mode Anomali: tahun spesifik vs baseline ──
      UI.setState.loadingProgress('Mengambil data tahun ' + year + '...');
      const rawYear  = await API.fetchYear(lat, lon, varKey, year);

      UI.setState.loadingProgress('Mengambil data klimatologi baseline...');
      const climData = await API.fetchClimatology(lat, lon, varKey);

      const yearData = API.processMonthlyData(rawYear, varKey);
      UI.setState.ready();
      UI.showModeInfo(mode, year);

      UI.updateMetrics(yearData.stats, yearData.unit);
      UI.updateChartHeader(
        CONFIG.VARIABLES[varKey],
        cityName,
        `Anomali ${year} vs Baseline`
      );
      UI.updateChartFooter(lat, lon, year);

      ChartManager.renderAnomaly(yearData, climData, cityName, year);

    } else {
      // ── Mode Single: satu tahun spesifik ──
      const rawData     = await API.fetchYear(lat, lon, varKey, year);
      const processedData = API.processMonthlyData(rawData, varKey);

      UI.setState.ready();
      UI.showModeInfo(mode, year);
      UI.updateMetrics(processedData.stats, processedData.unit);
      UI.updateChartHeader(processedData.varDef, cityName, year);
      UI.updateChartFooter(lat, lon, year);

      ChartManager.render(processedData, cityName, year);
    }

  } catch (err) {
    console.error('[Klima.id Section1] Error:', err);
    UI.setState.error(
      `Gagal mengambil data: ${err.message}. Pastikan koneksi internet aktif.`
    );
  } finally {
    UI.setButtonLoading(false);
  }
}

// ── Inisialisasi saat DOM siap ──────────────
document.addEventListener('DOMContentLoaded', () => {
  UI.initCitySelect();
  UI.initYearSelect();
  UI.initVarChips();
  UI.initModeSelect();

  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !document.getElementById('fetchBtn').disabled) {
      fetchClimateData();
    }
  });

  console.log('[Klima.id] Section 1 siap.');
});