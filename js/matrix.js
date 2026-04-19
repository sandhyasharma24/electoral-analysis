// ============================================
// MATRIX — Weighted Scoring Engine
// ============================================

import { FACTORS } from './data.js';

class MatrixEngine {
  constructor() {
    // Initialize weights from defaults
    this.weights = {};
    FACTORS.forEach(f => {
      this.weights[f.id] = f.defaultWeight;
    });
    this.listeners = [];
  }

  onChange(callback) {
    this.listeners.push(callback);
  }

  _notify() {
    this.listeners.forEach(cb => cb());
  }

  // Get current weights
  getWeights() {
    return { ...this.weights };
  }

  // Set a single weight
  setWeight(factorId, value) {
    this.weights[factorId] = Math.max(0, Math.min(100, value));
    this._notify();
  }

  // Set all weights
  setWeights(weights) {
    Object.keys(weights).forEach(k => {
      if (this.weights.hasOwnProperty(k)) {
        this.weights[k] = Math.max(0, Math.min(100, weights[k]));
      }
    });
    this._notify();
  }

  // Reset to defaults
  resetWeights() {
    FACTORS.forEach(f => {
      this.weights[f.id] = f.defaultWeight;
    });
    this._notify();
  }

  // Get total weight (should be 100)
  getTotalWeight() {
    return Object.values(this.weights).reduce((sum, w) => sum + w, 0);
  }

  // Calculate weighted score for a candidate
  calculateScore(candidate) {
    const totalWeight = this.getTotalWeight();
    if (totalWeight === 0) return 0;

    let score = 0;
    FACTORS.forEach(factor => {
      const factorScore = candidate.factors[factor.id] || 0;
      const weight = this.weights[factor.id] || 0;
      score += (factorScore * weight) / totalWeight;
    });
    return Math.round(score * 100) / 100;
  }

  // Calculate scores for all candidates
  calculateAllScores(candidates) {
    return candidates.map(c => ({
      candidate: c,
      weightedScore: this.calculateScore(c),
      factorBreakdown: this.getFactorBreakdown(c)
    }));
  }

  // Get factor-by-factor breakdown
  getFactorBreakdown(candidate) {
    const totalWeight = this.getTotalWeight();
    return FACTORS.map(factor => {
      const raw = candidate.factors[factor.id] || 0;
      const weight = this.weights[factor.id] || 0;
      const contribution = totalWeight > 0 ? (raw * weight) / totalWeight : 0;
      return {
        factorId: factor.id,
        factorName: factor.name,
        rawScore: raw,
        weight: weight,
        weightedContribution: Math.round(contribution * 100) / 100
      };
    });
  }

  // Generate comparative matrix data
  generateMatrix(candidates) {
    const scores = this.calculateAllScores(candidates);

    // Find strategic gaps (biggest difference between top and each candidate per factor)
    const gaps = {};
    FACTORS.forEach(factor => {
      const factorScores = candidates.map(c => ({
        id: c.id,
        name: c.name,
        score: c.factors[factor.id] || 0
      }));
      factorScores.sort((a, b) => b.score - a.score);
      gaps[factor.id] = {
        leader: factorScores[0],
        trailing: factorScores.slice(1),
        maxGap: factorScores[0].score - factorScores[factorScores.length - 1].score
      };
    });

    return {
      scores,
      gaps,
      factors: FACTORS,
      weights: this.getWeights()
    };
  }

  // Get normalized scores (sum to 100%)
  getNormalizedScores(candidates) {
    const scores = candidates.map(c => ({
      candidate: c,
      score: this.calculateScore(c)
    }));

    const total = scores.reduce((sum, s) => sum + s.score, 0);
    return scores.map(s => ({
      ...s,
      normalizedScore: total > 0 ? (s.score / total) * 100 : 0
    }));
  }

  // Get heatmap data (scores for all candidates across all factors)
  getHeatmapData(candidates) {
    return FACTORS.map(factor => ({
      factor: factor,
      scores: candidates.map(c => ({
        candidate: c,
        score: c.factors[factor.id] || 0,
        intensity: (c.factors[factor.id] || 0) / 100
      }))
    }));
  }
}

export { MatrixEngine };
