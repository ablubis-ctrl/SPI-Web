// ============================================
//  api.js — Pengambilan & Pemrosesan Data
// ============================================

const API = {

  // ── Fetch satu tahun ────────────────────────
  async fetchYear(lat, lon, varKey, year) {
    const varDef = CONFIG.VARIABLES[varKey];

    const params = new URLSearchParams({
      latitude:   lat,
      longitude:  lon,
      start_date: `${year}-01-01`,
      end_date:   `${year}-12-31`,
      daily:      varDef.apiKeys.join(','),
      timezone:   CONFIG.TIMEZONE,
      models:     CONFIG.MODEL
    });

    const res = await fetch(`${CONFIG.API_BASE_URL}?${params}`);
    if (!res.ok) throw new Error(`API ${res.status}: ${res.statusText}`);

    const data = await res.json();
    if (data.error) throw new Error(data.reason || 'Data tidak tersedia');

    return data;
  },

  // ── Fetch klimatologi 30 tahun ──────────────
  async fetchClimatology(lat, lon, varKey) {
    const varDef = CONFIG.VARIABLES[varKey];

    const params = new URLSearchParams({
      latitude:   lat,
      longitude:  lon,
      start_date: `${CONFIG.CLIM_START}-01-01`,
      end_date:   `${CONFIG.CLIM_END}-12-31`,
      daily:      varDef.apiKeys.join(','),
      timezone:   CONFIG.TIMEZONE,
      models:     CONFIG.MODEL
    });

    const res = await fetch(`${CONFIG.API_BASE_URL}?${params}`);
    if (!res.ok) throw new Error(`API ${res.status}: ${res.statusText}`);

    const data = await res.json();
    if (data.error) throw new Error(data.reason || 'Data tidak tersedia');

    return this._processClimatology(data, varKey);
  },

  // ── Proses data harian -> bulanan (satu tahun) ──
  processMonthlyData(rawData, varKey) {
    const varDef = CONFIG.VARIABLES[varKey];
    const daily  = rawData.daily;
    const dates  = daily.time;

    const sums   = varDef.apiKeys.map(() => Array(12).fill(0));
    const counts = Array(12).fill(0);

    dates.forEach((dateStr, i) => {
      const m = new Date(dateStr).getMonth();
      varDef.apiKeys.forEach((key, s) => {
        const v = daily[key]?.[i];
        if (v !== null && v !== undefined && !isNaN(v)) {
          sums[s][m] += v;
        }
      });
      counts[m]++;
    });

    const monthlyValues = sums.map(seriesSums =>
      seriesSums.map((sum, m) => {
        if (counts[m] === 0) return null;
        return parseFloat(
          (varDef.isAccumulative ? sum : sum / counts[m]).toFixed(1)
        );
      })
    );

    const allValues = monthlyValues.flat().filter(v => v !== null);
    return {
      monthlyValues,
      stats:  this._calcStats(allValues, varKey),
      unit:   varDef.unit,
      varDef
    };
  },

  // ── Proses 30 tahun -> klimatologi bulanan ──
  _processClimatology(rawData, varKey) {
    const varDef  = CONFIG.VARIABLES[varKey];
    const daily   = rawData.daily;
    const dates   = daily.time;
    const numYears = CONFIG.CLIM_END - CONFIG.CLIM_START + 1;

    // Kumpulkan nilai harian per bulan lintas semua tahun
    const monthBuckets = varDef.apiKeys.map(() =>
      Array.from({ length: 12 }, () => [])
    );

    dates.forEach((dateStr, i) => {
      const m = new Date(dateStr).getMonth();
      varDef.apiKeys.forEach((key, s) => {
        const v = daily[key]?.[i];
        if (v !== null && v !== undefined && !isNaN(v)) {
          monthBuckets[s][m].push(v);
        }
      });
    });

    const climatologyValues = monthBuckets.map(seriesBuckets =>
      seriesBuckets.map(bucket => {
        if (bucket.length === 0) return null;
        if (varDef.isAccumulative) {
          // Rata-rata akumulasi bulanan per tahun
          const totalSum = bucket.reduce((a, b) => a + b, 0);
          return parseFloat((totalSum / numYears).toFixed(1));
        } else {
          const avg = bucket.reduce((a, b) => a + b, 0) / bucket.length;
          return parseFloat(avg.toFixed(1));
        }
      })
    );

    return {
      climatologyValues,
      varDef,
      period: `${CONFIG.CLIM_START}–${CONFIG.CLIM_END}`
    };
  },

  // ── Hitung statistik ringkasan ──────────────
  _calcStats(values, varKey) {
    if (values.length === 0) {
      return { avg: null, max: null, min: null, total: null };
    }
    const isAcc = CONFIG.VARIABLES[varKey].isAccumulative;
    const sum   = values.reduce((a, b) => a + b, 0);
    return {
      avg:   parseFloat((sum / values.length).toFixed(1)),
      max:   parseFloat(Math.max(...values).toFixed(1)),
      min:   parseFloat(Math.min(...values).toFixed(1)),
      total: isAcc ? parseFloat(sum.toFixed(0)) : null
    };
  }

};