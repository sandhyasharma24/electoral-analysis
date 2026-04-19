// ============================================
// CHARTS — Chart.js Wrapper & Rendering
// ============================================

import { FACTORS } from './data.js';

class ChartManager {
  constructor() {
    this.charts = {};
  }

  // Destroy a chart if it exists
  _destroy(chartId) {
    if (this.charts[chartId]) {
      this.charts[chartId].destroy();
      delete this.charts[chartId];
    }
  }

  // Get common chart options
  _getCommonOptions() {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          titleColor: '#f1f5f9',
          bodyColor: '#94a3b8',
          borderColor: 'rgba(148, 163, 184, 0.2)',
          borderWidth: 1,
          cornerRadius: 8,
          padding: 12,
          titleFont: { family: 'Inter', size: 13, weight: '600' },
          bodyFont: { family: 'Inter', size: 12 },
          displayColors: true,
          boxPadding: 4
        }
      }
    };
  }

  // --- RADAR CHART ---
  renderRadar(canvasId, candidates) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId)?.getContext('2d');
    if (!ctx) return;

    const labels = FACTORS.map(f => f.name);

    const datasets = candidates.map(c => ({
      label: c.name,
      data: FACTORS.map(f => c.factors[f.id] || 0),
      borderColor: c.color,
      backgroundColor: c.color + '18',
      borderWidth: 2.5,
      pointBackgroundColor: c.color,
      pointBorderColor: '#0a0e1a',
      pointBorderWidth: 2,
      pointRadius: 4,
      pointHoverRadius: 7,
      fill: true
    }));

    this.charts[canvasId] = new Chart(ctx, {
      type: 'radar',
      data: { labels, datasets },
      options: {
        ...this._getCommonOptions(),
        scales: {
          r: {
            beginAtZero: true,
            max: 100,
            ticks: {
              stepSize: 20,
              color: '#475569',
              font: { family: 'JetBrains Mono', size: 10 },
              backdropColor: 'transparent'
            },
            grid: {
              color: 'rgba(148, 163, 184, 0.08)',
              circular: true
            },
            angleLines: {
              color: 'rgba(148, 163, 184, 0.08)'
            },
            pointLabels: {
              color: '#94a3b8',
              font: { family: 'Inter', size: 11, weight: '500' },
              padding: 12
            }
          }
        },
        plugins: {
          ...this._getCommonOptions().plugins,
          legend: {
            display: false
          }
        },
        animation: {
          duration: 1000,
          easing: 'easeOutQuart'
        }
      }
    });
  }

  // --- HORIZONTAL BAR CHART (Factor Comparison) ---
  renderFactorBars(canvasId, candidates) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId)?.getContext('2d');
    if (!ctx) return;

    const labels = FACTORS.map(f => f.name);

    const datasets = candidates.map(c => ({
      label: c.name,
      data: FACTORS.map(f => c.factors[f.id] || 0),
      backgroundColor: c.color + 'cc',
      borderColor: c.color,
      borderWidth: 1,
      borderRadius: 4,
      borderSkipped: false
    }));

    this.charts[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: { labels, datasets },
      options: {
        ...this._getCommonOptions(),
        indexAxis: 'y',
        scales: {
          x: {
            beginAtZero: true,
            max: 100,
            ticks: {
              color: '#64748b',
              font: { family: 'JetBrains Mono', size: 10 }
            },
            grid: {
              color: 'rgba(148, 163, 184, 0.06)'
            }
          },
          y: {
            ticks: {
              color: '#94a3b8',
              font: { family: 'Inter', size: 11, weight: '500' }
            },
            grid: {
              display: false
            }
          }
        },
        plugins: {
          ...this._getCommonOptions().plugins,
          tooltip: {
            ...this._getCommonOptions().plugins.tooltip,
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.x}/100`
            }
          }
        },
        animation: {
          duration: 800,
          easing: 'easeOutQuart'
        }
      }
    });
  }

  // --- DOUGHNUT GAUGE (PoW) ---
  renderPoWGauge(canvasId, pow, color) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId)?.getContext('2d');
    if (!ctx) return;

    const remaining = 100 - pow;

    this.charts[canvasId] = new Chart(ctx, {
      type: 'doughnut',
      data: {
        datasets: [{
          data: [pow, remaining],
          backgroundColor: [color, 'rgba(30, 41, 59, 0.5)'],
          borderWidth: 0,
          cutout: '78%',
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: false },
          tooltip: { enabled: false }
        },
        animation: {
          animateRotate: true,
          duration: 1200,
          easing: 'easeOutQuart'
        }
      }
    });
  }

  // --- GROUPED BAR CHART (Scenario Comparison) ---
  renderScenarioComparison(canvasId, scenarioData, candidates) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId)?.getContext('2d');
    if (!ctx) return;

    const labels = ['Low Turnout (55%)', 'Medium Turnout (67%)', 'High Turnout (75%)'];

    const datasets = candidates.map(c => ({
      label: c.name,
      data: [
        scenarioData.low.find(s => s.candidate.id === c.id)?.finalPoW || 0,
        scenarioData.medium.find(s => s.candidate.id === c.id)?.finalPoW || 0,
        scenarioData.high.find(s => s.candidate.id === c.id)?.finalPoW || 0
      ],
      backgroundColor: c.color + 'bb',
      borderColor: c.color,
      borderWidth: 1.5,
      borderRadius: 6,
      borderSkipped: false
    }));

    this.charts[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: { labels, datasets },
      options: {
        ...this._getCommonOptions(),
        scales: {
          x: {
            ticks: {
              color: '#94a3b8',
              font: { family: 'Inter', size: 11 }
            },
            grid: {
              display: false
            }
          },
          y: {
            beginAtZero: true,
            ticks: {
              color: '#64748b',
              font: { family: 'JetBrains Mono', size: 10 },
              callback: v => v + '%'
            },
            grid: {
              color: 'rgba(148, 163, 184, 0.06)'
            }
          }
        },
        plugins: {
          ...this._getCommonOptions().plugins,
          tooltip: {
            ...this._getCommonOptions().plugins.tooltip,
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y.toFixed(1)}%`
            }
          }
        },
        animation: {
          duration: 1000,
          easing: 'easeOutQuart'
        }
      }
    });
  }

  // --- STACKED BAR (Weighted Score Contribution) ---
  renderWeightedContribution(canvasId, matrixData) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId)?.getContext('2d');
    if (!ctx) return;

    const factorColors = ['#3b82f6', '#f43f5e', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4'];
    const labels = matrixData.scores.map(s => s.candidate.name);

    const datasets = FACTORS.map((factor, idx) => ({
      label: factor.name,
      data: matrixData.scores.map(s => {
        const breakdown = s.factorBreakdown.find(fb => fb.factorId === factor.id);
        return breakdown ? breakdown.weightedContribution : 0;
      }),
      backgroundColor: factorColors[idx] + 'bb',
      borderColor: factorColors[idx],
      borderWidth: 1,
      borderRadius: 3,
      borderSkipped: false
    }));

    this.charts[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: { labels, datasets },
      options: {
        ...this._getCommonOptions(),
        scales: {
          x: {
            stacked: true,
            ticks: {
              color: '#94a3b8',
              font: { family: 'Inter', size: 11, weight: '500' }
            },
            grid: { display: false }
          },
          y: {
            stacked: true,
            ticks: {
              color: '#64748b',
              font: { family: 'JetBrains Mono', size: 10 }
            },
            grid: {
              color: 'rgba(148, 163, 184, 0.06)'
            }
          }
        },
        plugins: {
          ...this._getCommonOptions().plugins,
          tooltip: {
            ...this._getCommonOptions().plugins.tooltip,
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y.toFixed(1)}`
            }
          }
        },
        animation: {
          duration: 900,
          easing: 'easeOutQuart'
        }
      }
    });
  }

  // --- LINE CHART (Loss Curve) ---
  renderLossCurve(canvasId, history) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId)?.getContext('2d');
    if (!ctx) return;

    const epochs = history.loss.map((_, i) => i + 1);

    this.charts[canvasId] = new Chart(ctx, {
      type: 'line',
      data: {
        labels: epochs,
        datasets: [
          {
            label: 'Training Loss',
            data: history.loss,
            borderColor: '#f43f5e',
            backgroundColor: '#f43f5e18',
            borderWidth: 2,
            pointRadius: 0,
            pointHoverRadius: 4,
            fill: true,
            tension: 0.3
          },
          {
            label: 'Validation Loss',
            data: history.val_loss,
            borderColor: '#f59e0b',
            backgroundColor: '#f59e0b18',
            borderWidth: 2,
            pointRadius: 0,
            pointHoverRadius: 4,
            fill: true,
            tension: 0.3
          }
        ]
      },
      options: {
        ...this._getCommonOptions(),
        scales: {
          x: {
            ticks: { color: '#64748b', font: { family: 'JetBrains Mono', size: 10 }, maxTicksLimit: 10 },
            grid: { color: 'rgba(148, 163, 184, 0.06)' },
            title: { display: true, text: 'Epoch', color: '#94a3b8', font: { family: 'Inter', size: 11 } }
          },
          y: {
            ticks: { color: '#64748b', font: { family: 'JetBrains Mono', size: 10 } },
            grid: { color: 'rgba(148, 163, 184, 0.06)' },
            title: { display: true, text: 'Loss', color: '#94a3b8', font: { family: 'Inter', size: 11 } }
          }
        },
        plugins: {
          ...this._getCommonOptions().plugins,
          legend: { display: true, labels: { color: '#94a3b8', font: { family: 'Inter', size: 11 }, boxWidth: 12, padding: 16 } }
        },
        animation: { duration: 300 }
      }
    });
  }

  // --- LINE CHART (Accuracy Curve) ---
  renderAccuracyCurve(canvasId, history) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId)?.getContext('2d');
    if (!ctx) return;

    const epochs = history.accuracy.map((_, i) => i + 1);

    this.charts[canvasId] = new Chart(ctx, {
      type: 'line',
      data: {
        labels: epochs,
        datasets: [
          {
            label: 'Training Accuracy',
            data: history.accuracy,
            borderColor: '#10b981',
            backgroundColor: '#10b98118',
            borderWidth: 2,
            pointRadius: 0,
            pointHoverRadius: 4,
            fill: true,
            tension: 0.3
          },
          {
            label: 'Validation Accuracy',
            data: history.val_accuracy,
            borderColor: '#3b82f6',
            backgroundColor: '#3b82f618',
            borderWidth: 2,
            pointRadius: 0,
            pointHoverRadius: 4,
            fill: true,
            tension: 0.3
          }
        ]
      },
      options: {
        ...this._getCommonOptions(),
        scales: {
          x: {
            ticks: { color: '#64748b', font: { family: 'JetBrains Mono', size: 10 }, maxTicksLimit: 10 },
            grid: { color: 'rgba(148, 163, 184, 0.06)' },
            title: { display: true, text: 'Epoch', color: '#94a3b8', font: { family: 'Inter', size: 11 } }
          },
          y: {
            ticks: { color: '#64748b', font: { family: 'JetBrains Mono', size: 10 }, callback: v => (v * 100).toFixed(0) + '%' },
            grid: { color: 'rgba(148, 163, 184, 0.06)' },
            title: { display: true, text: 'Accuracy', color: '#94a3b8', font: { family: 'Inter', size: 11 } }
          }
        },
        plugins: {
          ...this._getCommonOptions().plugins,
          legend: { display: true, labels: { color: '#94a3b8', font: { family: 'Inter', size: 11 }, boxWidth: 12, padding: 16 } },
          tooltip: {
            ...this._getCommonOptions().plugins.tooltip,
            callbacks: { label: (ctx) => `${ctx.dataset.label}: ${(ctx.parsed.y * 100).toFixed(1)}%` }
          }
        },
        animation: { duration: 300 }
      }
    });
  }

  // --- GROUPED BAR CHART (Ensemble Comparison) ---
  renderEnsembleChart(canvasId, ensembleData, candidates) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId)?.getContext('2d');
    if (!ctx) return;

    const labels = ensembleData.map(d => d.name);

    this.charts[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Neural Network',
            data: ensembleData.map(d => d.nn),
            backgroundColor: '#8b5cf6bb',
            borderColor: '#8b5cf6',
            borderWidth: 1.5,
            borderRadius: 6,
            borderSkipped: false
          },
          {
            label: 'Monte Carlo',
            data: ensembleData.map(d => d.mc),
            backgroundColor: '#06b6d4bb',
            borderColor: '#06b6d4',
            borderWidth: 1.5,
            borderRadius: 6,
            borderSkipped: false
          },
          {
            label: 'Weighted Formula',
            data: ensembleData.map(d => d.formula),
            backgroundColor: '#f59e0bbb',
            borderColor: '#f59e0b',
            borderWidth: 1.5,
            borderRadius: 6,
            borderSkipped: false
          }
        ]
      },
      options: {
        ...this._getCommonOptions(),
        scales: {
          x: {
            ticks: { color: '#94a3b8', font: { family: 'Inter', size: 11, weight: '500' } },
            grid: { display: false }
          },
          y: {
            beginAtZero: true,
            ticks: { color: '#64748b', font: { family: 'JetBrains Mono', size: 10 }, callback: v => v + '%' },
            grid: { color: 'rgba(148, 163, 184, 0.06)' }
          }
        },
        plugins: {
          ...this._getCommonOptions().plugins,
          legend: { display: true, labels: { color: '#94a3b8', font: { family: 'Inter', size: 11 }, boxWidth: 12, padding: 16 } },
          tooltip: {
            ...this._getCommonOptions().plugins.tooltip,
            callbacks: { label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y.toFixed(1)}%` }
          }
        },
        animation: { duration: 1000, easing: 'easeOutQuart' }
      }
    });
  }

  // Destroy all charts
  destroyAll() {
    Object.keys(this.charts).forEach(id => this._destroy(id));
  }
}

export { ChartManager };
