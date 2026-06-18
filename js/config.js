// ============================================
//  config.js — Konfigurasi & Konstanta
// ============================================

const CONFIG = {

  API_BASE_URL: 'https://archive-api.open-meteo.com/v1/archive',

  MONTHS: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
           'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'],

  // Tahun tersedia: 1994-2024 (30 tahun)
  YEAR_START: 1994,
  YEAR_END:   2024,

  // Baseline klimatologi
  CLIM_START: 1994,
  CLIM_END:   2024,

  // Tahun-tahun El Nino dan La Nina yang signifikan di Indonesia
  ENSO: {
    elnino: [1997, 2002, 2009, 2015, 2018, 2023],
    lanina: [1998, 1999, 2007, 2010, 2011, 2020, 2021]
  },

  MODEL:    'era5',
  TIMEZONE: 'auto',

  // Kota-kota Indonesia + regional
  CITIES: [
    // Jawa
    { name: 'Jakarta, DKI Jakarta',      lat: -6.21,  lon: 106.85 },
    { name: 'Bogor, Jawa Barat',         lat: -6.60,  lon: 106.80 },
    { name: 'Bandung, Jawa Barat',       lat: -6.91,  lon: 107.61 },
    { name: 'Semarang, Jawa Tengah',     lat: -6.97,  lon: 110.42 },
    { name: 'Yogyakarta, DIY',           lat: -7.80,  lon: 110.37 },
    { name: 'Surabaya, Jawa Timur',      lat: -7.25,  lon: 112.75 },
    { name: 'Malang, Jawa Timur',        lat: -7.97,  lon: 112.63 },
    // Sumatera
    { name: 'Medan, Sumatera Utara',     lat:  3.58,  lon:  98.67 },
    { name: 'Pekanbaru, Riau',           lat:  0.51,  lon: 101.45 },
    { name: 'Padang, Sumatera Barat',    lat: -0.95,  lon: 100.35 },
    { name: 'Palembang, Sumatera Selatan', lat: -2.99, lon: 104.75 },
    { name: 'Bandar Lampung, Lampung',   lat: -5.43,  lon: 105.26 },
    // Kalimantan
    { name: 'Pontianak, Kalimantan Barat', lat: -0.02, lon: 109.33 },
    { name: 'Banjarmasin, Kalimantan Selatan', lat: -3.32, lon: 114.59 },
    { name: 'Samarinda, Kalimantan Timur', lat: -0.50, lon: 117.14 },
    { name: 'Balikpapan, Kalimantan Timur', lat: -1.27, lon: 116.83 },
    // Sulawesi
    { name: 'Makassar, Sulawesi Selatan', lat: -5.14, lon: 119.43 },
    { name: 'Manado, Sulawesi Utara',    lat:  1.49,  lon: 124.84 },
    { name: 'Palu, Sulawesi Tengah',     lat: -0.90,  lon: 119.87 },
    // Bali & Nusa Tenggara
    { name: 'Denpasar, Bali',            lat: -8.65,  lon: 115.22 },
    { name: 'Mataram, NTB',              lat: -8.58,  lon: 116.12 },
    { name: 'Kupang, NTT',               lat: -10.17, lon: 123.61 },
    // Maluku & Papua
    { name: 'Ambon, Maluku',             lat: -3.70,  lon: 128.17 },
    { name: 'Jayapura, Papua',           lat: -2.53,  lon: 140.72 },
    { name: 'Sorong, Papua Barat',       lat: -0.88,  lon: 131.25 },
  ],

  // Definisi variabel iklim
  VARIABLES: {
    temp: {
      label:        'Suhu Harian',
      apiKeys:      ['temperature_2m_max', 'temperature_2m_min'],
      unit:         '\u00b0C',
      chartType:    'line',
      colors:       { primary: '#c44b2a', secondary: '#3a5aa0' },
      seriesLabels: ['Suhu Maks', 'Suhu Min'],
      isMultiSeries: true,
      isAccumulative: false,
      description:  'Suhu udara 2 meter di atas permukaan, rata-rata bulanan'
    },
    precip: {
      label:        'Curah Hujan',
      apiKeys:      ['precipitation_sum'],
      unit:         'mm',
      chartType:    'bar',
      colors:       { primary: '#3a5aa0', secondary: null },
      seriesLabels: ['Curah Hujan'],
      isMultiSeries: false,
      isAccumulative: true,
      description:  'Akumulasi curah hujan per bulan'
    },
    wind: {
      label:        'Kecepatan Angin Maks',
      apiKeys:      ['windspeed_10m_max'],
      unit:         'km/h',
      chartType:    'line',
      colors:       { primary: '#1a7a5e', secondary: null },
      seriesLabels: ['Angin Maks'],
      isMultiSeries: false,
      isAccumulative: false,
      description:  'Kecepatan angin maksimum harian pada ketinggian 10 meter'
    },
    et0: {
      label:        'Evapotranspirasi ET0',
      apiKeys:      ['et0_fao_evapotranspiration'],
      unit:         'mm/hari',
      chartType:    'bar',
      colors:       { primary: '#b06c10', secondary: null },
      seriesLabels: ['ET\u2080'],
      isMultiSeries: false,
      isAccumulative: true,
      description:  'Evapotranspirasi referensi FAO — indikator kebutuhan air tanaman'
    },
    humidity: {
      label:        'Kelembaban Relatif',
      apiKeys:      ['relativehumidity_2m_max', 'relativehumidity_2m_min'],
      unit:         '%',
      chartType:    'line',
      colors:       { primary: '#3a5aa0', secondary: '#7ab3e0' },
      seriesLabels: ['RH Maks', 'RH Min'],
      isMultiSeries:  true,
      isAccumulative: false,
      description:  'Kelembaban relatif udara pada ketinggian 2 meter'
    },
    radiation: {
      label:        'Radiasi Matahari',
      apiKeys:      ['shortwave_radiation_sum'],
      unit:         'MJ/m²',
      chartType:    'bar',
      colors:       { primary: '#b06c10', secondary: null },
      seriesLabels: ['Radiasi Matahari'],
      isMultiSeries:  false,
      isAccumulative: false,
      description:  'Total radiasi gelombang pendek harian di permukaan'
    },
  }

};