// ============================================
//  landing.js — Landing Page Interactivity
// ============================================

// data suhu utk animasi grafik
const annualTemperature = [
  { year: 1994, value: 27.36 },
  // ... semua data yang kamu punya
  { year: 2024, value: 28.39 }
];

// ── Nav scroll effect ──
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  if (window.scrollY > 40) {
    nav.classList.add('scrolled');
  } else {
    nav.classList.remove('scrolled');
  }
}, { passive: true });

// ── GEE link injection ──
// Ganti nilai GEE_URL dengan link GEE App dari temanmu
const GEE_URL = 'https://giviorineidventha.users.earthengine.app/';

function setGeeLinks() {
  const targets = ['navSatelit', 'cardSatelit'];
  targets.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.href = GEE_URL;
      el.target = '_blank';
      el.rel = 'noopener noreferrer';
    }
  });
}

setGeeLinks();

// ── Intersection Observer untuk card reveal ──
const cards = document.querySelectorAll('.module-card, .about-block');
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry, i) => {
    if (entry.isIntersecting) {
      entry.target.style.animationDelay = `${i * 0.08}s`;
      entry.target.classList.add('card-visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });

cards.forEach(card => {
  card.style.opacity = '0';
  card.style.transform = 'translateY(16px)';
  card.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
  observer.observe(card);
});

document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    document.querySelectorAll('.module-card, .about-block').forEach((el, i) => {
      setTimeout(() => {
        el.style.opacity = '';
        el.style.transform = '';
      }, i * 80);
    });
  }, 300);
  initHeroChart(); 
});

// utk bagian animasi grafik
function initHeroChart() {
  const canvas = document.getElementById('heroChart');
  if (!canvas) return; // keluar kalau elemen tidak ada

  const years = annualTemperature.map(d => d.year);
  const temps = annualTemperature.map(d => d.value);
  const animData = new Array(temps.length).fill(null);
  let frame = 0;

  const chart = new Chart(canvas.getContext('2d'), {
    type: 'line',
    data: {
      labels: years,
      datasets: [{
        label: 'Suhu (°C)',
        data: animData,
        borderColor: '#3DD68C',
        borderWidth: 2,
        pointRadius: 0,
        pointHoverRadius: 4,
        pointHoverBackgroundColor: '#3DD68C',
        tension: 0.4,
        fill: false
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: { label: ctx => ctx.parsed.y.toFixed(2) + ' °C' },
          backgroundColor: '#1f2937',
          titleColor: '#8b9099',
          bodyColor: '#f0f0f0',
          borderColor: '#2d3340',
          borderWidth: 0.5
        }
      },
      scales: {
        x: {
          ticks: { color: '#4b5563', font: { size: 10 }, maxTicksLimit: 8, autoSkip: true },
          grid: { color: '#1f2937' },
          border: { color: '#2d3340' }
        },
        y: {
          min: 26.5, max: 28.8,
          ticks: { color: '#4b5563', font: { size: 10 }, callback: v => v.toFixed(1) + '°' },
          grid: { color: '#1f2937' },
          border: { color: '#2d3340' }
        }
      }
    }
  });

let isAnimating = false;

function animate() {
    if (frame < temps.length) {
      animData[frame] = temps[frame];
      chart.data.datasets[0].data = [...animData];
      chart.update('none');
      const el = document.getElementById('cur-temp');
      if (el) el.textContent = temps[frame].toFixed(2) + ' °C';
      frame++;
      setTimeout(animate, 60);
    } else {
      isAnimating = false; // animasi selesai, boleh diulang lagi
    }
  }

const heroObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting && !isAnimating) {
      isAnimating = true;
      frame = 0;
      animData.fill(null);
      chart.data.datasets[0].data = [...animData];
      chart.update('none');
      setTimeout(animate, 400);
    }
  });
}, { threshold: 0.3 });

heroObserver.observe(canvas);
}
// untuk bagian about
function showDim(id, btn) {
  ['resolusi','cakupan','variabel'].forEach(d => {
    const el = document.getElementById('dim-' + d);
    if (el) el.classList.toggle('hidden', d !== id);
  });
  document.querySelectorAll('.dtab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
}