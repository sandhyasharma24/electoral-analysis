// ============================================
// APP — Main Orchestrator
// ============================================

import { CONSTITUENCIES, FACTORS, CANDIDATE_COLORS } from './data.js';
import { CandidateManager } from './candidates.js';
import { MatrixEngine } from './matrix.js';
import { PowEngine } from './pow.js';
import { ChartManager } from './charts.js';
import { SentimentEngine } from './sentiment.js';
import { ElectionMLModel, MonteCarloEngine } from './ml-model.js';

class App {
  constructor() {
    this.candidateManager = new CandidateManager();
    this.matrixEngine = new MatrixEngine();
    this.powEngine = new PowEngine(this.matrixEngine);
    this.chartManager = new ChartManager();
    this.sentimentEngine = new SentimentEngine();
    this.mlModel = new ElectionMLModel();
    this.monteCarlo = new MonteCarloEngine(this.matrixEngine);

    this.currentConstituency = null;
    this.currentView = 'dashboard';
    this.sentimentInterval = null;
    this.editingCandidateId = null;
  }

  // Initialize the app
  init() {
    this._bindNavigation();
    this._bindConstituencySelector();
    this._bindModalEvents();
    this._bindWeightSliders();
    this._bindMLEvents();

    // Load default constituency
    this.loadConstituency('varanasi');

    // Start sentiment ticker
    this._initSentimentTicker();

    // Listen for changes
    this.candidateManager.onChange(() => this._refreshAll());
    this.matrixEngine.onChange(() => this._refreshAll());

    // Start periodic sentiment updates
    this._startSentimentUpdates();
  }

  // --- NAVIGATION ---
  _bindNavigation() {
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const view = tab.dataset.view;
        this.switchView(view);
      });
    });
  }

  switchView(viewName) {
    this.currentView = viewName;
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    document.querySelector(`.nav-tab[data-view="${viewName}"]`)?.classList.add('active');

    document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
    document.getElementById(`view-${viewName}`)?.classList.add('active');

    // Re-render charts for the active view
    setTimeout(() => this._renderViewCharts(viewName), 100);
  }

  // --- CONSTITUENCY SELECTOR ---
  _bindConstituencySelector() {
    const selector = document.getElementById('constituency-select');
    if (!selector) return;

    // Populate options
    Object.keys(CONSTITUENCIES).forEach(key => {
      const c = CONSTITUENCIES[key];
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = `${c.name}, ${c.state}`;
      selector.appendChild(opt);
    });

    selector.addEventListener('change', (e) => {
      this.loadConstituency(e.target.value);
    });
  }

  loadConstituency(key) {
    const data = CONSTITUENCIES[key];
    if (!data) return;

    this.currentConstituency = { key, ...data };
    this.candidateManager.loadFromConstituency(data);

    // Update constituency info display
    this._renderConstituencyInfo();
    this._refreshAll();
  }

  _renderConstituencyInfo() {
    const c = this.currentConstituency;
    if (!c) return;

    const el = document.getElementById('constituency-info');
    if (!el) return;

    el.innerHTML = `
      <div class="constituency-name">${c.name}</div>
      <div class="constituency-meta">
        <span>📍 ${c.state}</span>
        <span>🗳️ ${(c.totalVoters / 100000).toFixed(1)}L Voters</span>
        <span>📊 ${c.prevTurnout}% Prev Turnout</span>
        <span>🏷️ ${c.type} Seat</span>
      </div>
      <div class="constituency-meta" style="margin-top: 8px;">
        <span>🕉️ Hindu: ${c.demographics.hindu}%</span>
        <span>☪️ Muslim: ${c.demographics.muslim}%</span>
        <span>OBC: ${c.demographics.obc}%</span>
        <span>SC/ST: ${c.demographics.sc + c.demographics.st}%</span>
      </div>
    `;
  }

  // --- MODAL EVENTS ---
  _bindModalEvents() {
    // Add candidate button
    document.getElementById('btn-add-candidate')?.addEventListener('click', () => {
      this.editingCandidateId = null;
      this._openModal('add');
    });

    // Modal close buttons
    document.getElementById('modal-close')?.addEventListener('click', () => this._closeModal());
    document.getElementById('modal-cancel')?.addEventListener('click', () => this._closeModal());
    document.getElementById('modal-overlay')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) this._closeModal();
    });

    // Modal save
    document.getElementById('modal-save')?.addEventListener('click', () => this._saveCandidate());

    // Factor score sliders in modal
    FACTORS.forEach(factor => {
      const slider = document.getElementById(`modal-${factor.id}`);
      const valueEl = document.getElementById(`modal-${factor.id}-value`);
      if (slider && valueEl) {
        slider.addEventListener('input', () => {
          valueEl.textContent = slider.value;
        });
      }
    });
  }

  _openModal(mode) {
    const overlay = document.getElementById('modal-overlay');
    const title = document.getElementById('modal-title');

    if (mode === 'add') {
      title.textContent = 'Add Candidate';
      document.getElementById('modal-name').value = '';
      document.getElementById('modal-party').value = '';
      document.getElementById('modal-type').value = 'challenger';
      document.getElementById('modal-description').value = '';
      FACTORS.forEach(f => {
        const slider = document.getElementById(`modal-${f.id}`);
        const value = document.getElementById(`modal-${f.id}-value`);
        if (slider) slider.value = f.id === 'incumbency' ? 0 : 50;
        if (value) value.textContent = f.id === 'incumbency' ? '0' : '50';
      });
    } else if (mode === 'edit' && this.editingCandidateId) {
      const candidate = this.candidateManager.getById(this.editingCandidateId);
      if (!candidate) return;
      title.textContent = 'Edit Candidate';
      document.getElementById('modal-name').value = candidate.name;
      document.getElementById('modal-party').value = candidate.party;
      document.getElementById('modal-type').value = candidate.type;
      document.getElementById('modal-description').value = candidate.description || '';
      FACTORS.forEach(f => {
        const slider = document.getElementById(`modal-${f.id}`);
        const value = document.getElementById(`modal-${f.id}-value`);
        if (slider) slider.value = candidate.factors[f.id];
        if (value) value.textContent = candidate.factors[f.id];
      });
    }

    overlay.classList.add('active');
  }

  _closeModal() {
    document.getElementById('modal-overlay')?.classList.remove('active');
    this.editingCandidateId = null;
  }

  _saveCandidate() {
    const name = document.getElementById('modal-name').value.trim();
    const party = document.getElementById('modal-party').value.trim();
    const type = document.getElementById('modal-type').value;
    const description = document.getElementById('modal-description').value.trim();

    if (!name || !party) {
      alert('Name and Party are required.');
      return;
    }

    const factors = {};
    FACTORS.forEach(f => {
      factors[f.id] = parseInt(document.getElementById(`modal-${f.id}`).value) || 0;
    });

    if (this.editingCandidateId) {
      this.candidateManager.update(this.editingCandidateId, {
        name, party,
        partyShort: party.substring(0, 4).toUpperCase(),
        type, description, factors
      });
    } else {
      this.candidateManager.add({ name, party, type, description, factors });
    }

    this._closeModal();
  }

  // --- WEIGHT SLIDERS ---
  _bindWeightSliders() {
    FACTORS.forEach(factor => {
      const slider = document.getElementById(`weight-${factor.id}`);
      const valueEl = document.getElementById(`weight-${factor.id}-value`);
      if (slider) {
        slider.value = factor.defaultWeight;
        slider.addEventListener('input', () => {
          const val = parseInt(slider.value);
          this.matrixEngine.setWeight(factor.id, val);
          if (valueEl) valueEl.textContent = val + '%';
          this._updateWeightTotal();
        });
      }
    });

    // Reset weights button
    document.getElementById('btn-reset-weights')?.addEventListener('click', () => {
      this.matrixEngine.resetWeights();
      FACTORS.forEach(f => {
        const slider = document.getElementById(`weight-${f.id}`);
        const value = document.getElementById(`weight-${f.id}-value`);
        if (slider) slider.value = f.defaultWeight;
        if (value) value.textContent = f.defaultWeight + '%';
      });
      this._updateWeightTotal();
    });

    // Swing voter slider
    const swingSlider = document.getElementById('swing-voter-slider');
    const swingValue = document.getElementById('swing-voter-value');
    if (swingSlider) {
      swingSlider.addEventListener('input', () => {
        this.powEngine.setSwingVoterPercent(parseInt(swingSlider.value));
        if (swingValue) swingValue.textContent = swingSlider.value + '%';
        this._refreshAll();
      });
    }

    this._updateWeightTotal();
  }

  _updateWeightTotal() {
    const total = this.matrixEngine.getTotalWeight();
    const el = document.getElementById('weight-total');
    if (el) {
      el.textContent = `Total: ${total}%`;
      el.className = 'weight-total ' + (total === 100 ? 'valid' : 'invalid');
    }
  }

  // --- SENTIMENT TICKER ---
  _initSentimentTicker() {
    const track = document.getElementById('ticker-track');
    if (track) {
      track.innerHTML = this.sentimentEngine.generateTickerHTML();
    }
  }

  _startSentimentUpdates() {
    // Update sentiment every 8 seconds
    this.sentimentInterval = setInterval(() => {
      const candidates = this.candidateManager.getAll();
      if (candidates.length === 0) return;

      const updates = this.sentimentEngine.simulateFluctuation(candidates);
      if (updates.length > 0) {
        // Update only sentiment-related displays (not full refresh to avoid jank)
        this._renderSentimentBadges();
      }
    }, 8000);
  }

  // --- RENDERING ---
  _refreshAll() {
    const candidates = this.candidateManager.getAll();
    if (candidates.length === 0) return;

    this._renderQuickStats(candidates);
    this._renderCandidateCards(candidates);
    this._renderMatrix(candidates);
    this._renderForecast(candidates);
    this._renderSentimentBadges();
    this._renderViewCharts(this.currentView);
  }

  _renderQuickStats(candidates) {
    const matrixData = this.matrixEngine.generateMatrix(candidates);
    const powResults = this.powEngine.calculateOverallPoW(candidates);
    const leader = powResults[0];

    // Leading candidate
    const leaderEl = document.getElementById('stat-leader');
    if (leaderEl) {
      leaderEl.innerHTML = `
        <div class="quick-stat-icon" style="background: ${leader.candidate.color}22; color: ${leader.candidate.color}">👑</div>
        <div class="quick-stat-content">
          <div class="quick-stat-value" style="color: ${leader.candidate.color}">${leader.candidate.name.split(' ')[0]}</div>
          <div class="quick-stat-label">Leading Candidate</div>
        </div>
      `;
    }

    // PoW leader
    const powEl = document.getElementById('stat-pow');
    if (powEl) {
      powEl.innerHTML = `
        <div class="quick-stat-icon" style="background: var(--accent-emerald-glow); color: var(--accent-emerald)">📊</div>
        <div class="quick-stat-content">
          <div class="quick-stat-value" style="color: var(--accent-emerald)">${leader.overallPoW.toFixed(1)}%</div>
          <div class="quick-stat-label">Highest PoW</div>
        </div>
      `;
    }

    // Candidate count
    const countEl = document.getElementById('stat-candidates');
    if (countEl) {
      countEl.innerHTML = `
        <div class="quick-stat-icon" style="background: var(--accent-violet-glow); color: var(--accent-violet)">👥</div>
        <div class="quick-stat-content">
          <div class="quick-stat-value" style="color: var(--accent-violet)">${candidates.length}</div>
          <div class="quick-stat-label">Candidates</div>
        </div>
      `;
    }

    // Competition level (closeness)
    const topTwo = powResults.slice(0, 2);
    const margin = topTwo.length > 1 ? (topTwo[0].overallPoW - topTwo[1].overallPoW).toFixed(1) : '—';
    const compEl = document.getElementById('stat-competition');
    if (compEl) {
      const level = margin < 5 ? 'Tight Race' : margin < 15 ? 'Moderate' : 'Runaway';
      const levelColor = margin < 5 ? 'var(--accent-rose)' : margin < 15 ? 'var(--accent-amber)' : 'var(--accent-emerald)';
      compEl.innerHTML = `
        <div class="quick-stat-icon" style="background: ${levelColor}22; color: ${levelColor}">⚡</div>
        <div class="quick-stat-content">
          <div class="quick-stat-value" style="color: ${levelColor}">${margin}%</div>
          <div class="quick-stat-label">${level}</div>
        </div>
      `;
    }
  }

  _renderCandidateCards(candidates) {
    const container = document.getElementById('candidate-cards');
    if (!container) return;

    const powResults = this.powEngine.calculateOverallPoW(candidates);

    container.innerHTML = candidates.map((c, idx) => {
      const pow = powResults.find(p => p.candidate.id === c.id);
      const powValue = pow ? pow.overallPoW.toFixed(1) : '—';
      const rank = pow ? pow.rank : idx + 1;
      const badge = c.type === 'incumbent' ? 'badge-incumbent' :
                    c.type === 'independent' ? 'badge-independent' : 'badge-challenger';

      const sentimentClass = this.sentimentEngine.getSentimentClass(c.factors.digitalSentiment);
      const sentimentLabel = this.sentimentEngine.getSentimentLabel(c.factors.digitalSentiment);

      return `
        <div class="candidate-card animate-fade-in-up" style="--candidate-color: ${c.color}; animation-delay: ${idx * 80}ms">
          <div style="display: flex; align-items: center; gap: var(--space-4); margin-bottom: var(--space-4)">
            <div class="candidate-avatar" style="background: ${c.color}">${c.name.charAt(0)}</div>
            <div class="candidate-info">
              <div class="candidate-name">${c.name}</div>
              <div class="candidate-party">${c.party}</div>
            </div>
            <span class="candidate-type-badge ${badge}">${c.type}</span>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-3)">
            <div>
              <div style="font-size: var(--text-xs); color: var(--text-tertiary)">PoW Score</div>
              <div style="font-size: var(--text-2xl); font-weight: 800; font-family: var(--font-mono); color: ${c.color}">${powValue}%</div>
            </div>
            <div style="text-align: right">
              <div style="font-size: var(--text-xs); color: var(--text-tertiary)">Rank</div>
              <div style="font-size: var(--text-2xl); font-weight: 800; font-family: var(--font-mono); color: var(--text-secondary)">#${rank}</div>
            </div>
          </div>
          <div style="display: flex; align-items: center; justify-content: space-between;">
            <span class="sentiment-badge ${sentimentClass}">📱 ${sentimentLabel}</span>
            <div class="candidate-actions">
              <button class="btn btn-sm btn-secondary" onclick="app.editCandidate('${c.id}')">✏️</button>
              <button class="btn btn-sm btn-danger" onclick="app.removeCandidate('${c.id}')">🗑️</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  _renderMatrix(candidates) {
    const container = document.getElementById('matrix-table-body');
    if (!container) return;

    // Render table header
    const thead = document.getElementById('matrix-table-head');
    if (thead) {
      thead.innerHTML = `
        <tr>
          <th style="min-width: 180px">Factor</th>
          <th style="width: 60px">Weight</th>
          ${candidates.map(c => `
            <th style="min-width: 120px; border-top: 3px solid ${c.color}">
              <div style="display: flex; align-items: center; gap: 6px;">
                <span style="width: 8px; height: 8px; border-radius: 50%; background: ${c.color}; flex-shrink: 0;"></span>
                ${c.name.split(' ')[0]}
              </div>
            </th>
          `).join('')}
        </tr>
      `;
    }

    // Render rows
    const matrixData = this.matrixEngine.generateMatrix(candidates);

    container.innerHTML = FACTORS.map(factor => {
      const weight = this.matrixEngine.getWeights()[factor.id];

      return `
        <tr>
          <td class="factor-name">${factor.icon} ${factor.name}</td>
          <td class="factor-weight">${weight}%</td>
          ${candidates.map(c => {
            const score = c.factors[factor.id] || 0;
            const intensity = score / 100;
            const bg = score >= 75 ? `rgba(16, 185, 129, ${intensity * 0.3})` :
                       score >= 50 ? `rgba(59, 130, 246, ${intensity * 0.25})` :
                       score >= 25 ? `rgba(245, 158, 11, ${intensity * 0.25})` :
                                     `rgba(244, 63, 94, ${intensity * 0.3})`;
            return `
              <td>
                <div class="heatmap-cell" style="background: ${bg}">
                  ${score}
                </div>
              </td>
            `;
          }).join('')}
        </tr>
      `;
    }).join('') + `
      <tr style="font-weight: 700; border-top: 2px solid var(--border-strong);">
        <td class="factor-name">📈 Weighted Total</td>
        <td class="factor-weight">100%</td>
        ${candidates.map(c => {
          const score = this.matrixEngine.calculateScore(c);
          return `<td><div class="heatmap-cell" style="background: ${c.color}22; color: ${c.color}; font-weight: 800;">${score.toFixed(1)}</div></td>`;
        }).join('')}
      </tr>
    `;

    // Render strategic gaps
    this._renderStrategicGaps(matrixData, candidates);
  }

  _renderStrategicGaps(matrixData, candidates) {
    const container = document.getElementById('strategic-gaps');
    if (!container) return;

    container.innerHTML = Object.keys(matrixData.gaps).map(factorId => {
      const gap = matrixData.gaps[factorId];
      const factor = FACTORS.find(f => f.id === factorId);
      if (!factor || gap.maxGap < 15) return ''; // Only show significant gaps

      return `
        <div style="margin-bottom: var(--space-3);">
          <div style="display: flex; justify-content: space-between; font-size: var(--text-xs); margin-bottom: 4px;">
            <span style="color: var(--text-secondary)">${factor.icon} ${factor.name}</span>
            <span style="color: var(--accent-amber); font-family: var(--font-mono)">Gap: ${gap.maxGap}pts</span>
          </div>
          <div style="display: flex; gap: 4px; height: 6px;">
            ${candidates.map(c => {
              const score = c.factors[factorId] || 0;
              return `<div class="gap-bar" style="flex: ${score}; background: ${c.color}; border-radius: var(--radius-full); min-width: 4px;" title="${c.name}: ${score}"></div>`;
            }).join('')}
          </div>
        </div>
      `;
    }).join('');
  }

  _renderForecast(candidates) {
    const scenarioData = this.powEngine.calculateAllScenarios(candidates);
    const overallPoW = this.powEngine.calculateOverallPoW(candidates);

    // Render PoW gauges
    const gaugeRow = document.getElementById('pow-gauges');
    if (gaugeRow) {
      gaugeRow.innerHTML = overallPoW.map(p => `
        <div class="gauge-card">
          <div style="position: relative; width: 100px; height: 100px;">
            <canvas id="gauge-${p.candidate.id}" width="100" height="100"></canvas>
            <div class="pow-gauge-text">
              <div class="pow-value" style="color: ${p.candidate.color}">${p.overallPoW.toFixed(1)}%</div>
              <div class="pow-label">PoW</div>
            </div>
          </div>
          <div class="gauge-candidate-name" style="color: ${p.candidate.color}">${p.candidate.name}</div>
          <div class="gauge-candidate-party">${p.candidate.partyShort}</div>
          <div style="font-size: var(--text-xs); color: var(--text-muted); font-family: var(--font-mono);">Confidence: ${p.confidence}%</div>
        </div>
      `).join('');

      // Render gauge charts
      setTimeout(() => {
        overallPoW.forEach(p => {
          this.chartManager.renderPoWGauge(`gauge-${p.candidate.id}`, p.overallPoW, p.candidate.color);
        });
      }, 50);
    }

    // Render ranking table
    const rankingTable = document.getElementById('ranking-table');
    if (rankingTable) {
      rankingTable.innerHTML = overallPoW.map((p, idx) => `
        <div style="display: flex; align-items: center; gap: var(--space-4); padding: var(--space-3) var(--space-4); border-radius: var(--radius-md); background: ${idx === 0 ? p.candidate.color + '12' : 'transparent'}; border: 1px solid ${idx === 0 ? p.candidate.color + '30' : 'transparent'}; margin-bottom: var(--space-2); transition: all var(--transition-fast);">
          <div style="width: 28px; height: 28px; border-radius: 50%; display:flex; align-items:center; justify-content:center; font-size: var(--text-sm); font-weight: 800; background: ${p.candidate.color}22; color: ${p.candidate.color}; font-family: var(--font-mono);">${p.rank}</div>
          <div style="flex:1;">
            <div style="font-size: var(--text-sm); font-weight: 600;">${p.candidate.name}</div>
            <div style="font-size: var(--text-xs); color: var(--text-tertiary);">${p.candidate.partyShort}</div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: var(--text-md); font-weight: 800; font-family: var(--font-mono); color: ${p.candidate.color}">${p.overallPoW.toFixed(1)}%</div>
            <div style="display: flex; gap: var(--space-2); font-size: var(--text-xs); color: var(--text-muted); font-family: var(--font-mono);">
              <span title="Low Turnout">L:${p.scenarioBreakdown.low?.toFixed(0) || '—'}%</span>
              <span title="Medium Turnout">M:${p.scenarioBreakdown.medium?.toFixed(0) || '—'}%</span>
              <span title="High Turnout">H:${p.scenarioBreakdown.high?.toFixed(0) || '—'}%</span>
            </div>
          </div>
        </div>
      `).join('');
    }
  }

  _renderSentimentBadges() {
    // Update sentiment badges in candidate cards (targeted update)
    const candidates = this.candidateManager.getAll();
    candidates.forEach(c => {
      const badge = document.querySelector(`.candidate-card[style*="${c.color}"] .sentiment-badge`);
      if (badge) {
        const cls = this.sentimentEngine.getSentimentClass(c.factors.digitalSentiment);
        const label = this.sentimentEngine.getSentimentLabel(c.factors.digitalSentiment);
        badge.className = `sentiment-badge ${cls}`;
        badge.textContent = `📱 ${label}`;
      }
    });
  }

  _renderViewCharts(viewName) {
    const candidates = this.candidateManager.getAll();
    if (candidates.length === 0) return;

    if (viewName === 'dashboard' || viewName === 'matrix') {
      this.chartManager.renderRadar('chart-radar', candidates);
      this.chartManager.renderFactorBars('chart-factor-bars', candidates);

      // Render weighted contribution chart
      const matrixData = this.matrixEngine.generateMatrix(candidates);
      this.chartManager.renderWeightedContribution('chart-contribution', matrixData);
    }

    if (viewName === 'forecast' || viewName === 'dashboard') {
      const scenarioData = this.powEngine.calculateAllScenarios(candidates);
      this.chartManager.renderScenarioComparison('chart-scenarios', scenarioData, candidates);

      // Re-render gauges
      const overallPoW = this.powEngine.calculateOverallPoW(candidates);
      overallPoW.forEach(p => {
        this.chartManager.renderPoWGauge(`gauge-${p.candidate.id}`, p.overallPoW, p.candidate.color);
      });
    }

    if (viewName === 'mlmodel') {
      const history = this.mlModel.getTrainingHistory();
      if (history.loss.length > 0) {
        this.chartManager.renderLossCurve('chart-loss', history);
        this.chartManager.renderAccuracyCurve('chart-accuracy', history);
      }
      this._renderEnsemble(candidates);
    }
  }

  // --- CHART LEGEND ---
  renderChartLegend(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const candidates = this.candidateManager.getAll();
    container.innerHTML = candidates.map(c => `
      <div class="chart-legend-item">
        <span class="chart-legend-dot" style="background: ${c.color}"></span>
        <span>${c.name} (${c.partyShort})</span>
      </div>
    `).join('');
  }

  // --- ML MODEL EVENTS ---
  _bindMLEvents() {
    // Train button
    const trainBtn = document.getElementById('btn-train-model');
    if (trainBtn) {
      trainBtn.addEventListener('click', () => this._startTraining());
    }

    // Monte Carlo button
    const mcBtn = document.getElementById('btn-run-mc');
    if (mcBtn) {
      mcBtn.addEventListener('click', () => this._runMonteCarlo());
    }

    // ML model event listeners
    this.mlModel.onChange((event, data) => {
      switch (event) {
        case 'training_start':
          this._onTrainingStart(data);
          break;
        case 'epoch_end':
          this._onEpochEnd(data);
          break;
        case 'training_complete':
          this._onTrainingComplete(data);
          break;
      }
    });
  }

  async _startTraining() {
    if (this.mlModel.isTraining) return;
    await this.mlModel.train(80);
  }

  _onTrainingStart(data) {
    const trainBtn = document.getElementById('btn-train-model');
    if (trainBtn) {
      trainBtn.disabled = true;
      trainBtn.textContent = '⏳ Training…';
    }
    document.getElementById('untrained-state').style.display = 'none';
    document.getElementById('training-active').style.display = 'block';
    document.getElementById('epoch-log').innerHTML = '';
  }

  _onEpochEnd(data) {
    const { epoch, totalEpochs, loss, val_loss, accuracy, val_accuracy } = data;
    const pct = ((epoch / totalEpochs) * 100).toFixed(0);

    // Progress bar
    const bar = document.getElementById('training-progress-bar');
    if (bar) bar.style.width = pct + '%';

    const text = document.getElementById('training-progress-text');
    if (text) text.textContent = `Epoch ${epoch}/${totalEpochs}`;

    // Stats
    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val != null ? val.toFixed(4) : '—';
    };
    setVal('stat-loss', loss);
    setVal('stat-val-loss', val_loss);
    setVal('stat-accuracy', accuracy);
    setVal('stat-val-accuracy', val_accuracy);

    // Epoch log (last 8)
    const log = document.getElementById('epoch-log');
    if (log) {
      const entry = document.createElement('div');
      entry.style.cssText = 'font-size: 11px; font-family: var(--font-mono); color: var(--text-tertiary); padding: 2px 0; border-bottom: 1px solid rgba(148,163,184,0.06);';
      entry.textContent = `Epoch ${epoch} — loss: ${loss?.toFixed(4)} | val_loss: ${val_loss?.toFixed(4)} | acc: ${(accuracy * 100)?.toFixed(1)}% | val_acc: ${(val_accuracy * 100)?.toFixed(1)}%`;
      log.appendChild(entry);
      // Keep only last 8 entries visible
      while (log.children.length > 8) log.removeChild(log.firstChild);
      log.scrollTop = log.scrollHeight;
    }

    // Update model params display
    const paramsEl = document.getElementById('model-params');
    if (paramsEl && this.mlModel.model) {
      paramsEl.textContent = this.mlModel.model.countParams().toLocaleString() + ' params';
    }

    // Live update charts every 5 epochs
    if (epoch % 5 === 0 || epoch === totalEpochs) {
      const history = this.mlModel.getTrainingHistory();
      this.chartManager.renderLossCurve('chart-loss', history);
      this.chartManager.renderAccuracyCurve('chart-accuracy', history);
    }
  }

  _onTrainingComplete(data) {
    const trainBtn = document.getElementById('btn-train-model');
    if (trainBtn) {
      trainBtn.disabled = false;
      trainBtn.textContent = '🔄 Re-Train Model';
    }

    // Render feature importance
    this._renderFeatureImportance();

    // Render final charts
    const history = this.mlModel.getTrainingHistory();
    this.chartManager.renderLossCurve('chart-loss', history);
    this.chartManager.renderAccuracyCurve('chart-accuracy', history);

    // Render ensemble
    const candidates = this.candidateManager.getAll();
    this._renderEnsemble(candidates);
  }

  _renderFeatureImportance() {
    const container = document.getElementById('feature-importance-container');
    if (!container) return;

    const importance = this.mlModel.getFeatureImportance();
    const entries = Object.entries(importance).sort((a, b) => b[1] - a[1]);
    const maxVal = entries.length > 0 ? entries[0][1] : 1;

    const featureLabels = {
      incumbency: '🏛️ Incumbency',
      partyStrength: '🏴 Party Strength',
      pastWork: '📊 Past Work',
      personalBase: '👥 Personal Base',
      castBase: '🏘️ Caste/Religious Base',
      digitalSentiment: '📱 Digital Sentiment',
      relativePartyAdv: '⚡ Rel. Party Advantage',
      relativePersonalAdv: '⚡ Rel. Personal Advantage',
      relativeCasteAdv: '⚡ Rel. Caste Advantage',
      competitionDensity: '📈 Competition Density',
      isIncumbent: '🔘 Is Incumbent (binary)'
    };

    container.innerHTML = entries.map(([key, value]) => {
      const pct = maxVal > 0 ? (value / maxVal) * 100 : 0;
      const label = featureLabels[key] || key;
      return `
        <div style="margin-bottom: var(--space-3);">
          <div style="display: flex; justify-content: space-between; font-size: var(--text-xs); margin-bottom: 4px;">
            <span style="color: var(--text-secondary)">${label}</span>
            <span style="font-family: var(--font-mono); color: var(--accent-violet)">${value.toFixed(1)}%</span>
          </div>
          <div style="height: 6px; background: rgba(30,41,59,0.6); border-radius: var(--radius-full); overflow: hidden;">
            <div style="height: 100%; width: ${pct}%; background: linear-gradient(90deg, #8b5cf6, #a78bfa); border-radius: var(--radius-full); transition: width 0.6s ease;"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  _runMonteCarlo() {
    const candidates = this.candidateManager.getAll();
    if (candidates.length === 0) return;

    const mcBtn = document.getElementById('btn-run-mc');
    if (mcBtn) {
      mcBtn.disabled = true;
      mcBtn.textContent = '⏳ Simulating…';
    }

    // Run async-ish via setTimeout so the UI updates
    setTimeout(() => {
      const results = this.monteCarlo.simulate(candidates);
      this._renderMCResults(results);
      this._renderEnsemble(candidates);

      if (mcBtn) {
        mcBtn.disabled = false;
        mcBtn.textContent = '🎲 Run Simulation';
      }
    }, 50);
  }

  _renderMCResults(results) {
    const container = document.getElementById('mc-results-container');
    if (!container) return;

    container.innerHTML = results.map((r, idx) => {
      const c = r.candidate;
      const p = r.percentiles;
      return `
        <div style="margin-bottom: var(--space-4); padding: var(--space-3) var(--space-4); border-radius: var(--radius-md); background: ${idx === 0 ? c.color + '12' : 'rgba(15,23,42,0.4)'}; border: 1px solid ${idx === 0 ? c.color + '30' : 'rgba(148,163,184,0.08)'}">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-2);">
            <div style="display: flex; align-items: center; gap: var(--space-2);">
              <span style="width: 10px; height: 10px; border-radius: 50%; background: ${c.color}; flex-shrink: 0;"></span>
              <span style="font-size: var(--text-sm); font-weight: 600;">${c.name}</span>
            </div>
            <span style="font-size: var(--text-lg); font-weight: 800; font-family: var(--font-mono); color: ${c.color}">${r.winProbability.toFixed(1)}%</span>
          </div>
          <div style="display: flex; gap: var(--space-3); font-size: 10px; font-family: var(--font-mono); color: var(--text-muted);">
            <span>P5: ${p.p5?.toFixed(1)}</span>
            <span>P25: ${p.p25?.toFixed(1)}</span>
            <span style="color: var(--text-secondary); font-weight: 600;">P50: ${p.p50?.toFixed(1)}</span>
            <span>P75: ${p.p75?.toFixed(1)}</span>
            <span>P95: ${p.p95?.toFixed(1)}</span>
          </div>
          <div style="margin-top: 6px; height: 4px; background: rgba(30,41,59,0.6); border-radius: var(--radius-full); overflow: hidden;">
            <div style="height: 100%; width: ${r.winProbability}%; background: ${c.color}; border-radius: var(--radius-full); transition: width 0.5s ease;"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  _renderEnsemble(candidates) {
    if (candidates.length === 0) return;

    const mlPredictions = this.mlModel.predict(candidates);
    const mcResults = this.monteCarlo.getResults();
    const formulaPoW = this.powEngine.calculateOverallPoW(candidates);

    // Build ensemble data
    const ensembleData = candidates.map(c => {
      const nn = mlPredictions ? mlPredictions.find(p => p.candidate.id === c.id)?.mlPoW || 0 : 0;
      const mc = mcResults ? mcResults.find(r => r.candidate.id === c.id)?.winProbability || 0 : 0;
      const formula = formulaPoW.find(p => p.candidate.id === c.id)?.overallPoW || 0;

      // Weighted ensemble: NN 40%, MC 35%, Formula 25%
      const hasNN = mlPredictions != null;
      const hasMC = mcResults != null;
      let ensemble;
      if (hasNN && hasMC) {
        ensemble = nn * 0.4 + mc * 0.35 + formula * 0.25;
      } else if (hasNN) {
        ensemble = nn * 0.5 + formula * 0.5;
      } else if (hasMC) {
        ensemble = mc * 0.5 + formula * 0.5;
      } else {
        ensemble = formula;
      }

      return { candidate: c, name: c.name, nn, mc, formula, ensemble: Math.round(ensemble * 100) / 100 };
    });

    ensembleData.sort((a, b) => b.ensemble - a.ensemble);

    // Render table
    const tbody = document.getElementById('ensemble-table-body');
    if (tbody) {
      tbody.innerHTML = ensembleData.map((d, idx) => {
        const c = d.candidate;
        return `
          <tr style="${idx === 0 ? 'background: ' + c.color + '0a;' : ''}">
            <td style="font-weight: 800; color: ${c.color}; font-family: var(--font-mono);">#${idx + 1}</td>
            <td style="font-weight: 600;">${c.name}</td>
            <td style="color: var(--text-tertiary);">${c.partyShort}</td>
            <td style="font-family: var(--font-mono); color: #8b5cf6;">${d.nn > 0 ? d.nn.toFixed(1) + '%' : '—'}</td>
            <td style="font-family: var(--font-mono); color: #06b6d4;">${d.mc > 0 ? d.mc.toFixed(1) + '%' : '—'}</td>
            <td style="font-family: var(--font-mono); color: #f59e0b;">${d.formula.toFixed(1)}%</td>
            <td style="font-family: var(--font-mono); font-weight: 800; color: var(--accent-emerald);">${d.ensemble.toFixed(1)}%</td>
            <td>
              <div style="height: 6px; width: 60px; background: rgba(30,41,59,0.6); border-radius: var(--radius-full); overflow: hidden;">
                <div style="height: 100%; width: ${Math.min(100, d.ensemble)}%; background: ${c.color}; border-radius: var(--radius-full);"></div>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }

    // Render ensemble chart
    this.chartManager.renderEnsembleChart('chart-ensemble', ensembleData, candidates);
  }

  // --- PUBLIC API (called from HTML onclick) ---
  editCandidate(id) {
    this.editingCandidateId = id;
    this._openModal('edit');
  }

  removeCandidate(id) {
    if (this.candidateManager.count() <= 2) {
      alert('Minimum 2 candidates required for comparison.');
      return;
    }
    if (confirm('Remove this candidate from the analysis?')) {
      this.candidateManager.remove(id);
    }
  }
}

// --- BOOTSTRAP ---
const app = new App();
window.app = app; // Expose for onclick handlers

document.addEventListener('DOMContentLoaded', () => {
  app.init();
});
