// ============================================
// ML MODEL — TensorFlow.js Neural Network
// for Electoral Win Prediction
// ============================================

class ElectionMLModel {
  constructor() {
    this.model = null;
    this.isTraining = false;
    this.isTrained = false;
    this.trainingHistory = { loss: [], val_loss: [], accuracy: [], val_accuracy: [] };
    this.featureNames = [
      'incumbency', 'partyStrength', 'pastWork',
      'personalBase', 'castBase', 'digitalSentiment'
    ];
    this.featureImportance = {};
    this.listeners = [];
    this.trainingData = null;
    this.epoch = 0;
    this.totalEpochs = 0;
  }

  onChange(callback) {
    this.listeners.push(callback);
  }

  _notify(event, data) {
    this.listeners.forEach(cb => cb(event, data));
  }

  // --------------------------------------------------
  // Generate synthetic historical election training data
  // based on realistic Indian election patterns
  // --------------------------------------------------
  _generateTrainingData(numSamples = 2000) {
    const features = [];
    const labels = [];

    for (let i = 0; i < numSamples; i++) {
      // Generate a "race" with 2-6 candidates
      const numCandidates = 2 + Math.floor(Math.random() * 5);
      const candidates = [];

      for (let j = 0; j < numCandidates; j++) {
        const isIncumbent = j === 0 && Math.random() > 0.3;
        candidates.push({
          incumbency: isIncumbent ? 30 + Math.random() * 70 : Math.random() * 15,
          partyStrength: 10 + Math.random() * 90,
          pastWork: 5 + Math.random() * 95,
          personalBase: 10 + Math.random() * 90,
          castBase: 5 + Math.random() * 95,
          digitalSentiment: 5 + Math.random() * 95
        });
      }

      // Determine winner using a realistic model:
      // Indian elections are heavily influenced by party + caste + incumbency
      const scores = candidates.map(c => {
        let score = 0;
        score += c.partyStrength * (0.22 + Math.random() * 0.08);      // 22-30% weight
        score += c.castBase * (0.18 + Math.random() * 0.06);           // 18-24% weight
        score += c.personalBase * (0.15 + Math.random() * 0.06);       // 15-21% weight
        score += c.pastWork * (0.10 + Math.random() * 0.06);           // 10-16% weight
        score += c.digitalSentiment * (0.06 + Math.random() * 0.06);   // 6-12% weight

        // Incumbency is complex: can be + or -
        if (c.incumbency > 50) {
          // Anti-incumbency risk
          const antiIncumbencyRoll = Math.random();
          if (antiIncumbencyRoll > 0.6) {
            score -= c.incumbency * 0.08; // Anti-incumbency penalty
          } else {
            score += c.incumbency * 0.12; // Positive incumbency
          }
        } else if (c.incumbency > 20) {
          score += c.incumbency * 0.10;
        }

        // Add noise to simulate real-world unpredictability
        score += (Math.random() - 0.5) * 15;

        // Non-linear interactions
        // Strong party + strong caste = synergy bonus
        if (c.partyStrength > 65 && c.castBase > 65) {
          score += 8 + Math.random() * 5;
        }
        // Weak party + strong personal base = slight compensation
        if (c.partyStrength < 35 && c.personalBase > 70) {
          score += 5 + Math.random() * 3;
        }
        // High digital sentiment + youth demographics boost
        if (c.digitalSentiment > 75) {
          score += 3 + Math.random() * 4;
        }

        return Math.max(0, score);
      });

      // Winner is the highest scorer
      const maxScore = Math.max(...scores);
      const winnerIdx = scores.indexOf(maxScore);

      // Create training samples: for each candidate, did they win?
      candidates.forEach((c, idx) => {
        // Normalize features to 0-1 range
        const feature = this.featureNames.map(f => c[f] / 100);

        // Add relative features (how this candidate compares to field)
        const avgParty = candidates.reduce((s, x) => s + x.partyStrength, 0) / numCandidates;
        const avgPersonal = candidates.reduce((s, x) => s + x.personalBase, 0) / numCandidates;
        const avgCast = candidates.reduce((s, x) => s + x.castBase, 0) / numCandidates;

        feature.push((c.partyStrength - avgParty) / 100);    // relative party advantage
        feature.push((c.personalBase - avgPersonal) / 100);  // relative personal advantage
        feature.push((c.castBase - avgCast) / 100);          // relative caste advantage
        feature.push(numCandidates / 8);                      // competition density
        feature.push(c.incumbency > 20 ? 1 : 0);             // is incumbent binary

        features.push(feature);
        labels.push(idx === winnerIdx ? 1 : 0);
      });
    }

    return { features, labels };
  }

  // --------------------------------------------------
  // Build the neural network architecture
  // --------------------------------------------------
  _buildModel() {
    const model = tf.sequential();

    // Input layer + first hidden layer
    model.add(tf.layers.dense({
      inputShape: [11], // 6 base features + 5 engineered features
      units: 64,
      activation: 'relu',
      kernelInitializer: 'glorotUniform',
      kernelRegularizer: tf.regularizers.l2({ l2: 0.001 })
    }));
    model.add(tf.layers.batchNormalization());
    model.add(tf.layers.dropout({ rate: 0.3 }));

    // Second hidden layer
    model.add(tf.layers.dense({
      units: 32,
      activation: 'relu',
      kernelRegularizer: tf.regularizers.l2({ l2: 0.001 })
    }));
    model.add(tf.layers.batchNormalization());
    model.add(tf.layers.dropout({ rate: 0.2 }));

    // Third hidden layer
    model.add(tf.layers.dense({
      units: 16,
      activation: 'relu'
    }));

    // Output layer — sigmoid for binary classification (win/lose)
    model.add(tf.layers.dense({
      units: 1,
      activation: 'sigmoid'
    }));

    model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'binaryCrossentropy',
      metrics: ['accuracy']
    });

    return model;
  }

  // --------------------------------------------------
  // Train the model
  // --------------------------------------------------
  async train(epochs = 80) {
    if (this.isTraining) return;
    this.isTraining = true;
    this.epoch = 0;
    this.totalEpochs = epochs;
    this.trainingHistory = { loss: [], val_loss: [], accuracy: [], val_accuracy: [] };
    this._notify('training_start', { epochs });

    // Generate training data
    const data = this._generateTrainingData(2500);
    this.trainingData = data;

    // Convert to tensors
    const xs = tf.tensor2d(data.features);
    const ys = tf.tensor2d(data.labels, [data.labels.length, 1]);

    // Build the model
    if (this.model) this.model.dispose();
    this.model = this._buildModel();

    // Train
    try {
      await this.model.fit(xs, ys, {
        epochs: epochs,
        batchSize: 64,
        validationSplit: 0.2,
        shuffle: true,
        callbacks: {
          onEpochEnd: (epoch, logs) => {
            this.epoch = epoch + 1;
            this.trainingHistory.loss.push(logs.loss);
            this.trainingHistory.val_loss.push(logs.val_loss);
            this.trainingHistory.accuracy.push(logs.acc);
            this.trainingHistory.val_accuracy.push(logs.val_acc);
            this._notify('epoch_end', {
              epoch: epoch + 1,
              totalEpochs: epochs,
              loss: logs.loss,
              val_loss: logs.val_loss,
              accuracy: logs.acc,
              val_accuracy: logs.val_acc
            });
          }
        }
      });
    } catch (e) {
      console.error('Training error:', e);
    }

    // Calculate feature importance via permutation
    this._calculateFeatureImportance(data);

    this.isTrained = true;
    this.isTraining = false;

    // Cleanup tensors
    xs.dispose();
    ys.dispose();

    this._notify('training_complete', {
      finalLoss: this.trainingHistory.loss[this.trainingHistory.loss.length - 1],
      finalAccuracy: this.trainingHistory.accuracy[this.trainingHistory.accuracy.length - 1],
      finalValAccuracy: this.trainingHistory.val_accuracy[this.trainingHistory.val_accuracy.length - 1]
    });
  }

  // --------------------------------------------------
  // Calculate feature importance via permutation
  // --------------------------------------------------
  _calculateFeatureImportance(data) {
    if (!this.model) return;

    const allFeatureNames = [
      ...this.featureNames,
      'relativePartyAdv', 'relativePersonalAdv', 'relativeCasteAdv',
      'competitionDensity', 'isIncumbent'
    ];

    // Get baseline accuracy
    const xs = tf.tensor2d(data.features);
    const ys = tf.tensor2d(data.labels, [data.labels.length, 1]);
    const baselinePred = this.model.predict(xs);
    const baselineAcc = this._calcAccuracy(baselinePred, ys);

    this.featureImportance = {};

    // For each feature, shuffle it and measure accuracy drop
    for (let i = 0; i < allFeatureNames.length; i++) {
      const shuffled = data.features.map(row => [...row]);
      // Shuffle column i
      const colValues = shuffled.map(row => row[i]);
      for (let j = colValues.length - 1; j > 0; j--) {
        const k = Math.floor(Math.random() * (j + 1));
        [colValues[j], colValues[k]] = [colValues[k], colValues[j]];
      }
      shuffled.forEach((row, idx) => { row[i] = colValues[idx]; });

      const shufXs = tf.tensor2d(shuffled);
      const shufPred = this.model.predict(shufXs);
      const shufAcc = this._calcAccuracy(shufPred, ys);

      this.featureImportance[allFeatureNames[i]] = Math.max(0, baselineAcc - shufAcc);

      shufXs.dispose();
      shufPred.dispose();
    }

    // Normalize importance to sum to 100
    const total = Object.values(this.featureImportance).reduce((s, v) => s + v, 0);
    if (total > 0) {
      Object.keys(this.featureImportance).forEach(k => {
        this.featureImportance[k] = (this.featureImportance[k] / total) * 100;
      });
    }

    xs.dispose();
    ys.dispose();
    baselinePred.dispose();
  }

  _calcAccuracy(predictions, labels) {
    const preds = predictions.arraySync().flat();
    const labs = labels.arraySync().flat();
    let correct = 0;
    for (let i = 0; i < preds.length; i++) {
      if ((preds[i] >= 0.5 ? 1 : 0) === labs[i]) correct++;
    }
    return correct / preds.length;
  }

  // --------------------------------------------------
  // PREDICT: Win probability for a set of candidates
  // --------------------------------------------------
  predict(candidates) {
    if (!this.model || !this.isTrained) return null;

    const numCandidates = candidates.length;
    const avgParty = candidates.reduce((s, c) => s + c.factors.partyStrength, 0) / numCandidates;
    const avgPersonal = candidates.reduce((s, c) => s + c.factors.personalBase, 0) / numCandidates;
    const avgCast = candidates.reduce((s, c) => s + c.factors.castBase, 0) / numCandidates;

    const features = candidates.map(c => [
      c.factors.incumbency / 100,
      c.factors.partyStrength / 100,
      c.factors.pastWork / 100,
      c.factors.personalBase / 100,
      c.factors.castBase / 100,
      c.factors.digitalSentiment / 100,
      (c.factors.partyStrength - avgParty) / 100,
      (c.factors.personalBase - avgPersonal) / 100,
      (c.factors.castBase - avgCast) / 100,
      numCandidates / 8,
      c.factors.incumbency > 20 ? 1 : 0
    ]);

    const inputTensor = tf.tensor2d(features);
    const rawPredictions = this.model.predict(inputTensor);
    const rawScores = rawPredictions.arraySync().flat();

    inputTensor.dispose();
    rawPredictions.dispose();

    // Normalize to sum to 100%
    const total = rawScores.reduce((s, v) => s + v, 0);
    const normalized = rawScores.map(s => total > 0 ? (s / total) * 100 : 0);

    return candidates.map((c, idx) => ({
      candidate: c,
      rawScore: rawScores[idx],
      mlPoW: Math.round(normalized[idx] * 100) / 100,
      confidence: Math.round(Math.min(95, Math.max(40,
        50 + (rawScores[idx] - 0.5) * 60 + (this.trainingHistory.val_accuracy.slice(-1)[0] || 0.5) * 20
      )))
    })).sort((a, b) => b.mlPoW - a.mlPoW);
  }

  // --------------------------------------------------
  // Get model summary info
  // --------------------------------------------------
  getModelSummary() {
    if (!this.model) return null;
    const layers = [];
    this.model.layers.forEach(layer => {
      layers.push({
        name: layer.name,
        type: layer.getClassName(),
        outputShape: layer.outputShape,
        params: layer.countParams()
      });
    });
    return {
      totalParams: this.model.countParams(),
      layers,
      isTrained: this.isTrained,
      trainingEpochs: this.trainingHistory.loss.length,
      finalAccuracy: this.trainingHistory.accuracy.slice(-1)[0],
      finalValAccuracy: this.trainingHistory.val_accuracy.slice(-1)[0],
      finalLoss: this.trainingHistory.loss.slice(-1)[0]
    };
  }

  getTrainingHistory() {
    return { ...this.trainingHistory };
  }

  getFeatureImportance() {
    return { ...this.featureImportance };
  }
}

// ============================================
// MONTE CARLO SIMULATION ENGINE
// ============================================

class MonteCarloEngine {
  constructor(matrixEngine) {
    this.matrix = matrixEngine;
    this.numSimulations = 5000;
    this.results = null;
  }

  // Run Monte Carlo simulation
  simulate(candidates) {
    const results = candidates.map(c => ({
      candidate: c,
      wins: 0,
      avgScore: 0,
      scores: [],
      percentiles: {}
    }));

    const weights = this.matrix.getWeights();
    const totalWeight = this.matrix.getTotalWeight();

    for (let sim = 0; sim < this.numSimulations; sim++) {
      const simScores = candidates.map((c, idx) => {
        let score = 0;

        // Add noise to each factor (simulate uncertainty)
        Object.keys(weights).forEach(factorId => {
          const baseScore = c.factors[factorId] || 0;
          // Gaussian noise with stddev proportional to uncertainty
          const noise = this._gaussianRandom() * 8; // ±8 point uncertainty
          const noisyScore = Math.max(0, Math.min(100, baseScore + noise));
          const weight = weights[factorId] || 0;
          score += (noisyScore * weight) / (totalWeight || 1);
        });

        // Random turnout effect
        const turnoutVariance = this._gaussianRandom() * 5;
        const partyBonus = (c.factors.partyStrength / 100) * turnoutVariance;
        score += partyBonus;

        // Random swing voter effect
        const swingEffect = this._gaussianRandom() * 3;
        const sentimentBonus = (c.factors.digitalSentiment / 100) * swingEffect;
        score += sentimentBonus;

        // Black swan events (rare, high-impact)
        if (Math.random() < 0.02) {
          score += (Math.random() > 0.5 ? 1 : -1) * (5 + Math.random() * 10);
        }

        return { idx, score: Math.max(0, score) };
      });

      // Determine winner
      const maxScore = Math.max(...simScores.map(s => s.score));
      const winnerIdx = simScores.find(s => s.score === maxScore).idx;
      results[winnerIdx].wins++;

      // Track scores
      simScores.forEach(s => {
        results[s.idx].scores.push(s.score);
        results[s.idx].avgScore += s.score;
      });
    }

    // Calculate final stats
    results.forEach(r => {
      r.avgScore /= this.numSimulations;
      r.winProbability = (r.wins / this.numSimulations) * 100;
      r.scores.sort((a, b) => a - b);
      r.percentiles = {
        p5: r.scores[Math.floor(this.numSimulations * 0.05)],
        p25: r.scores[Math.floor(this.numSimulations * 0.25)],
        p50: r.scores[Math.floor(this.numSimulations * 0.50)],
        p75: r.scores[Math.floor(this.numSimulations * 0.75)],
        p95: r.scores[Math.floor(this.numSimulations * 0.95)]
      };
      // Create histogram bins
      r.histogram = this._createHistogram(r.scores, 20);
    });

    results.sort((a, b) => b.winProbability - a.winProbability);
    this.results = results;
    return results;
  }

  _gaussianRandom() {
    // Box-Muller transform
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  }

  _createHistogram(values, numBins) {
    const min = Math.min(...values);
    const max = Math.max(...values);
    const binWidth = (max - min) / numBins;
    const bins = Array(numBins).fill(0);
    const binLabels = [];

    for (let i = 0; i < numBins; i++) {
      binLabels.push(Math.round(min + i * binWidth));
    }

    values.forEach(v => {
      let binIdx = Math.floor((v - min) / binWidth);
      if (binIdx >= numBins) binIdx = numBins - 1;
      bins[binIdx]++;
    });

    // Normalize
    const maxCount = Math.max(...bins);
    return { bins: bins.map(b => b / maxCount), labels: binLabels, counts: bins };
  }

  setSimulationCount(count) {
    this.numSimulations = Math.max(1000, Math.min(20000, count));
  }

  getResults() {
    return this.results;
  }
}

export { ElectionMLModel, MonteCarloEngine };
