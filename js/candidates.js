// ============================================
// CANDIDATES — Data Model & CRUD
// ============================================

import { CANDIDATE_COLORS } from './data.js';

class CandidateManager {
  constructor() {
    this.candidates = [];
    this.nextId = 1;
    this.listeners = [];
  }

  // Subscribe to changes
  onChange(callback) {
    this.listeners.push(callback);
  }

  _notify() {
    this.listeners.forEach(cb => cb(this.candidates));
  }

  // Load candidates from constituency data
  loadFromConstituency(constituencyData) {
    this.candidates = constituencyData.candidates.map((c, idx) => ({
      ...c,
      color: CANDIDATE_COLORS[idx % CANDIDATE_COLORS.length],
      index: idx
    }));
    this.nextId = this.candidates.length + 1;
    this._notify();
  }

  // Add a new candidate
  add(candidateData) {
    const idx = this.candidates.length;
    const candidate = {
      id: `custom-${this.nextId++}`,
      name: candidateData.name,
      party: candidateData.party,
      partyShort: candidateData.partyShort || candidateData.party.substring(0, 3).toUpperCase(),
      type: candidateData.type || 'challenger',
      description: candidateData.description || '',
      factors: {
        incumbency: candidateData.factors?.incumbency || 0,
        partyStrength: candidateData.factors?.partyStrength || 50,
        pastWork: candidateData.factors?.pastWork || 50,
        personalBase: candidateData.factors?.personalBase || 50,
        castBase: candidateData.factors?.castBase || 50,
        digitalSentiment: candidateData.factors?.digitalSentiment || 50
      },
      color: CANDIDATE_COLORS[idx % CANDIDATE_COLORS.length],
      index: idx
    };
    this.candidates.push(candidate);
    this._notify();
    return candidate;
  }

  // Update a candidate
  update(id, updates) {
    const idx = this.candidates.findIndex(c => c.id === id);
    if (idx === -1) return null;
    this.candidates[idx] = { ...this.candidates[idx], ...updates };
    if (updates.factors) {
      this.candidates[idx].factors = { ...this.candidates[idx].factors, ...updates.factors };
    }
    this._notify();
    return this.candidates[idx];
  }

  // Remove a candidate
  remove(id) {
    this.candidates = this.candidates.filter(c => c.id !== id);
    // Reassign colors
    this.candidates.forEach((c, idx) => {
      c.color = CANDIDATE_COLORS[idx % CANDIDATE_COLORS.length];
      c.index = idx;
    });
    this._notify();
  }

  // Get all candidates
  getAll() {
    return [...this.candidates];
  }

  // Get candidate by ID
  getById(id) {
    return this.candidates.find(c => c.id === id) || null;
  }

  // Get count
  count() {
    return this.candidates.length;
  }

  // Export as JSON
  exportJSON() {
    return JSON.stringify(this.candidates, null, 2);
  }

  // Import from JSON
  importJSON(json) {
    try {
      const data = JSON.parse(json);
      if (Array.isArray(data)) {
        this.candidates = data.map((c, idx) => ({
          ...c,
          color: CANDIDATE_COLORS[idx % CANDIDATE_COLORS.length],
          index: idx
        }));
        this._notify();
        return true;
      }
    } catch (e) {
      console.error('Import failed:', e);
    }
    return false;
  }
}

export { CandidateManager };
