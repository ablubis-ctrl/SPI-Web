// ============================================
//  chart.js — Rendering Grafik Chart.js
// ============================================

const ChartManager = (() => {

  let chartInstance    = null;
  let lastYearData     = null;
  let lastClimData     = null;
  let lastMode         = 'single';

  // ── Render mode single (satu tahun) ────────
  function render(processedData, cityName, year) {
    lastYearData = processedData;
    lastMode     = 'single';

    const { monthlyValues, varDef } = processedData;
    const datasets = _buildDatasets(monthlyValues, varDef);

    _draw({
      type:     varDef.chartType,
      labels:   CONFIG.MONTHS,
      datasets,
      varDef,
      cityName,
      yearLabel: year
    });

    _renderLegend(varDef);
    _showEnsoLegend();
  }

  // ── Render mode klimatologi ─────────────────
  function renderClimatology(climData, cityName) {
    lastClimData = climData;
    lastMode     = 'climatology';

    const { climatologyValues, varDef } = climData;
    const datasets = _buildDatasets(climatologyValues, varDef, true);

    _draw({
      type:      varDef.chartType,
      labels:    CONFIG.MONTHS,
      datasets,
      varDef,
      cityName,
      yearLabel: `Klimatologi ${climData.period}`
    });

    _renderLegend(varDef);
    // Tidak tampilkan ENSO legend di mode klimatologi
    document.getElementById('ensoLegend').classList.add('hidden');
  }

  // ── Render mode anomali ─────────────────────
  function renderAnomaly(yearData, climData, cityName, year) {
    lastYearData = yearData;
    lastClimData = climData;
    lastMode     = 'anomaly';

    const varDef = yearData.varDef;

    // Hitung anomali: nilai tahun - baseline klimatologi
    const anomalyValues = yearData.monthlyValues.map((series, s) =>
      series.map((val, m) => {
        const base = climData.climatologyValues[s]?.[m];
        if (val === null || base === null) return null;
        return parseFloat((val - base).toFixed(1));
      })
    );

    // Dataset 1: bar anomali
    const anomalyColor = anomalyValues[0].map(v =>
      v === null ? 'rgba(0,0,0,0)' :
      v >= 0 ? 'rgba(196,75,42,0.75)' : 'rgba(58,90,160,0.75)'
    );

    const datasets = [{
      label:           'Anomali',
      data:            anomalyValues[0],
      backgroundColor: anomalyColor,
      borderColor:     anomalyColor.map(c => c.replace('0.75', '1')),
      borderWidth:     1,
      borderRadius:    3,
      borderSkipped:   false
    }];

    _draw({
      type:      'bar',
      labels:    CONFIG.MONTHS,
      datasets,
      varDef,
      cityName,
      yearLabel: `Anomali ${year}`
    });

    // Custom legend untuk anomali
    const legendEl = document.getElementById('legendEl');
    legendEl.innerHTML = `
      <div class="legend-item">
        <div class="legend-dot" style="background-color:#c44b2a"></div>
        <span>Di atas normal</span>
      </div>
      <div class="legend-item">
        <div class="legend-dot" style="background-color:#3a5aa0"></div>
        <span>Di bawah normal</span>
      </div>
    `;

    _showEnsoLegend();
  }

  // ── Update ENSO annotations ─────────────────
  function updateEnsoAnnotations() {
    // Dipanggil saat toggle ENSO pill — cukup re-render chart aktif
    if (!chartInstance || lastMode === 'climatology') return;
    // Chart sudah ada, ENSO overlay di CSS/HTML bukan di canvas
    // Tidak perlu re-render chart
  }

  // ── Core draw function ──────────────────────
  function _draw({ type, labels, datasets, varDef, cityName, yearLabel }) {
    const canvas = document.getElementById('mainChart');
    const ctx    = canvas.getContext('2d');

    if (chartInstance) {
      chartInstance.destroy();
      chartInstance = null;
    }

    chartInstance = new Chart(ctx, {
      type,
      data: { labels, datasets },
      options: {
        responsive:          true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(26,29,35,0.92)',
            titleColor:      '#ffffff',
            bodyColor:       '#c8cdd6',
            borderColor:     'rgba(255,255,255,0.08)',
            borderWidth:     1,
            padding:         12,
            callbacks: {
              title: items =>
                `${CONFIG.MONTHS[items[0].dataIndex]} — ${yearLabel}`,
              label: item =>
                ` ${item.dataset.label}: ${
                  item.parsed.y !== null
                    ? item.parsed.y + ' ' + varDef.unit
                    : 'N/A'
                }`
            }
          }
        },
        scales: {
          x: {
            grid:   { color: 'rgba(0,0,0,0.04)', drawTicks: false },
            ticks:  { font: { size: 11 }, color: '#9299a8',
                      autoSkip: false, maxRotation: 0 },
            border: { dash: [4, 4] }
          },
          y: {
            grid:   { color: 'rgba(0,0,0,0.04)' },
            ticks:  { font: { size: 11 }, color: '#9299a8',
                      callback: v => `${v} ${varDef.unit}` },
            border: { dash: [4, 4] }
          }
        },
        animation: { duration: 500, easing: 'easeInOutQuart' }
      }
    });
  }

  // ── Build datasets ──────────────────────────
  function _buildDatasets(monthlyValues, varDef, isClimatology = false) {
    const colors = [varDef.colors.primary, varDef.colors.secondary];

    return monthlyValues.map((seriesData, i) => {
      const color = colors[i];
      const label = varDef.seriesLabels[i];

      if (varDef.chartType === 'bar') {
        return {
          label,
          data:            seriesData,
          backgroundColor: color + 'bb',
          borderColor:     color,
          borderWidth:     1,
          borderRadius:    4,
          borderSkipped:   false
        };
      } else {
        const isDashed = i === 1;
        return {
          label,
          data:               seriesData,
          borderColor:        color,
          backgroundColor:    color + (isClimatology ? '30' : '15'),
          borderWidth:        isClimatology ? 3 : 2.5,
          borderDash:         isDashed ? [6, 4] : [],
          tension:            0.4,
          fill:               !varDef.isMultiSeries,
          pointRadius:        4,
          pointHoverRadius:   6,
          pointBackgroundColor: color,
          pointBorderColor:   '#fff',
          pointBorderWidth:   1.5
        };
      }
    });
  }

  // ── Render legend ───────────────────────────
  function _renderLegend(varDef) {
    const legendEl = document.getElementById('legendEl');
    const colors   = [varDef.colors.primary, varDef.colors.secondary];

    legendEl.innerHTML = varDef.seriesLabels.map((label, i) => {
      const color  = colors[i];
      const isDash = i === 1 && varDef.chartType === 'line';
      return `
        <div class="legend-item">
          <div class="legend-dot"
               style="background-color: ${isDash ? 'transparent' : color};
                      ${isDash ? `border-top: 2px dashed ${color};` : ''}">
          </div>
          <span>${label}</span>
        </div>
      `;
    }).join('');
  }

  // ── Tampilkan ENSO legend ───────────────────
  function _showEnsoLegend() {
    const ensoLegend = document.getElementById('ensoLegend');
    if (ensoLegend) ensoLegend.classList.remove('hidden');
  }

  function destroy() {
    if (chartInstance) {
      chartInstance.destroy();
      chartInstance = null;
    }
  }

  return { render, renderClimatology, renderAnomaly, updateEnsoAnnotations, destroy };

})();