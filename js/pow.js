// ============================================
// POW — Probability of Win Engine
// ============================================

class PowEngine {
  constructor(matrixEngine) {
    this.matrix = matrixEngine;
    this.scenarios = {
      low: { name: 'Low Turnout', turnout: 55, description: 'Favors strong personal base' },
      medium: { name: 'Medium Turnout', turnout: 67, description: 'Balanced scenario' },
      high: { name: 'High Turnout', turnout: 75, description: 'Favors strong party machines' }
    };
    this.swingVoterPercent = 12; // Default 12% swing voters
  }

  // Calculate base PoW from normalized scores
  calculateBasePoW(candidates) {
    const normalized = this.matrix.getNormalizedScores(candidates);
    return normalized.map(n => ({
      candidate: n.candidate,
      basePoW: n.normalizedScore
    }));
  }

  // Apply turnout adjustment
  _applyTurnoutAdjustment(candidate, turnoutPercent) {
    // Higher turnout helps party-strength candidates
    // Lower turnout helps personal-base candidates
    const partyFactor = candidate.factors.partyStrength / 100;
    const personalFactor = candidate.factors.personalBase / 100;

    const normalizedTurnout = (turnoutPercent - 50) / 50; // -1 to +1

    // Party candidates benefit from high turnout
    const turnoutBonus = normalizedTurnout * (partyFactor - personalFactor) * 5;

    return turnoutBonus;
  }

  // Apply swing voter distribution
  _applySwingVoterEffect(candidate, swingPercent) {
    // Swing voters influenced by digital sentiment + past work
    const sentimentFactor = candidate.factors.digitalSentiment / 100;
    const workFactor = candidate.factors.pastWork / 100;

    const swingAttraction = ((sentimentFactor * 0.6) + (workFactor * 0.4)) * swingPercent;
    return swingAttraction;
  }

  // Calculate incumbency modifier
  _getIncumbencyModifier(candidate) {
    if (candidate.type !== 'incumbent') return 0;

    const incumbencyScore = candidate.factors.incumbency;
    // Score > 60 = positive incumbency, < 40 = anti-incumbency
    if (incumbencyScore >= 60) {
      return (incumbencyScore - 60) * 0.15; // Bonus up to +6%
    } else if (incumbencyScore <= 40) {
      return (incumbencyScore - 40) * 0.2; // Penalty up to -8%
    }
    return 0;
  }

  // Full PoW calculation for a single scenario
  calculateScenarioPoW(candidates, scenarioKey) {
    const scenario = this.scenarios[scenarioKey];
    const basePows = this.calculateBasePoW(candidates);

    // Calculate raw adjusted scores
    const adjusted = basePows.map(bp => {
      const turnoutAdj = this._applyTurnoutAdjustment(bp.candidate, scenario.turnout);
      const swingAdj = this._applySwingVoterEffect(bp.candidate, this.swingVoterPercent);
      const incumbencyMod = this._getIncumbencyModifier(bp.candidate);

      const rawAdjusted = bp.basePoW + turnoutAdj + swingAdj + incumbencyMod;
      return {
        candidate: bp.candidate,
        basePoW: bp.basePoW,
        turnoutAdjustment: turnoutAdj,
        swingVoterEffect: swingAdj,
        incumbencyModifier: incumbencyMod,
        rawAdjusted: Math.max(1, rawAdjusted) // Floor at 1%
      };
    });

    // Re-normalize so all PoWs sum to 100%
    const totalRaw = adjusted.reduce((sum, a) => sum + a.rawAdjusted, 0);
    return adjusted.map(a => ({
      ...a,
      finalPoW: Math.round((a.rawAdjusted / totalRaw) * 10000) / 100,
      scenario: scenario
    }));
  }

  // Calculate all scenarios
  calculateAllScenarios(candidates) {
    return {
      low: this.calculateScenarioPoW(candidates, 'low'),
      medium: this.calculateScenarioPoW(candidates, 'medium'),
      high: this.calculateScenarioPoW(candidates, 'high')
    };
  }

  // Get overall PoW (weighted average of scenarios)
  calculateOverallPoW(candidates) {
    const scenarios = this.calculateAllScenarios(candidates);

    // Weight: medium most likely, then high, then low
    const scenarioWeights = { low: 0.2, medium: 0.5, high: 0.3 };

    return candidates.map(candidate => {
      let overallPoW = 0;
      const scenarioBreakdown = {};

      Object.keys(scenarios).forEach(key => {
        const candidateResult = scenarios[key].find(s => s.candidate.id === candidate.id);
        if (candidateResult) {
          overallPoW += candidateResult.finalPoW * scenarioWeights[key];
          scenarioBreakdown[key] = candidateResult.finalPoW;
        }
      });

      // Calculate confidence (based on score spread)
      const scores = Object.values(scenarioBreakdown);
      const spread = Math.max(...scores) - Math.min(...scores);
      const confidence = Math.max(50, 100 - spread * 3);

      return {
        candidate,
        overallPoW: Math.round(overallPoW * 100) / 100,
        scenarioBreakdown,
        confidence: Math.round(confidence),
        rank: 0 // Will be assigned after sorting
      };
    }).sort((a, b) => b.overallPoW - a.overallPoW)
      .map((result, idx) => ({ ...result, rank: idx + 1 }));
  }

  // Get swing voter percentage
  getSwingVoterPercent() {
    return this.swingVoterPercent;
  }

  // Set swing voter percentage
  setSwingVoterPercent(percent) {
    this.swingVoterPercent = Math.max(0, Math.min(30, percent));
  }

  // Get scenarios config
  getScenarios() {
    return { ...this.scenarios };
  }
}

export { PowEngine };
