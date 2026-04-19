// ============================================
// SENTIMENT — Simulated OSINT Feed
// ============================================

import { SENTIMENT_FEED } from './data.js';

class SentimentEngine {
  constructor() {
    this.feed = [...SENTIMENT_FEED];
    this.tickerItems = [];
    this.isRunning = false;
    this.interval = null;
    this.listeners = [];
    this._shuffleFeed();
  }

  onChange(callback) {
    this.listeners.push(callback);
  }

  _notify(item) {
    this.listeners.forEach(cb => cb(item));
  }

  _shuffleFeed() {
    for (let i = this.feed.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.feed[i], this.feed[j]] = [this.feed[j], this.feed[i]];
    }
  }

  // Generate ticker HTML
  generateTickerHTML() {
    const items = this.feed.map(item => {
      const icon = item.sentiment === 'positive' ? '📈' :
                   item.sentiment === 'negative' ? '📉' : '➡️';
      return `<span class="ticker-item">${icon} <strong>${item.candidate}:</strong> ${item.text}</span>`;
    });
    // Duplicate for seamless scrolling
    return items.join('') + items.join('');
  }

  // Get sentiment color class
  getSentimentClass(score) {
    if (score >= 65) return 'sentiment-positive';
    if (score <= 35) return 'sentiment-negative';
    return 'sentiment-neutral';
  }

  // Get sentiment label
  getSentimentLabel(score) {
    if (score >= 75) return 'Highly Positive';
    if (score >= 55) return 'Positive';
    if (score >= 45) return 'Neutral';
    if (score >= 25) return 'Negative';
    return 'Highly Negative';
  }

  // Simulate a sentiment fluctuation for candidates
  simulateFluctuation(candidates) {
    const updated = [];
    candidates.forEach(c => {
      // Small random fluctuation ±3
      const change = Math.round((Math.random() - 0.5) * 6);
      const newScore = Math.max(5, Math.min(95, c.factors.digitalSentiment + change));
      if (newScore !== c.factors.digitalSentiment) {
        updated.push({
          candidate: c,
          oldScore: c.factors.digitalSentiment,
          newScore: newScore,
          change: newScore - c.factors.digitalSentiment
        });
        c.factors.digitalSentiment = newScore;
      }
    });
    return updated;
  }

  // Generate a random OSINT update
  generateRandomUpdate(candidates) {
    const templates = [
      { text: 'Social media mentions surged by {n}% in last 2 hours', sentiment: 'positive' },
      { text: 'Negative news article trending on regional portals', sentiment: 'negative' },
      { text: 'Campaign rally video reaches {n}K views', sentiment: 'positive' },
      { text: 'Fact-check report on recent claims published', sentiment: 'neutral' },
      { text: 'Local newspaper endorsement received', sentiment: 'positive' },
      { text: 'Rival campaign launches counter-narrative on Twitter/X', sentiment: 'negative' },
      { text: 'WhatsApp group analytics show {n}% message sharing rate', sentiment: 'positive' },
      { text: 'Ground reporter notes thin crowd at recent public meeting', sentiment: 'negative' },
      { text: 'Celebrity endorsement post goes viral', sentiment: 'positive' },
      { text: 'Income tax notice rumour circulating on social media', sentiment: 'negative' }
    ];

    const candidate = candidates[Math.floor(Math.random() * candidates.length)];
    const template = templates[Math.floor(Math.random() * templates.length)];
    const n = Math.floor(Math.random() * 50) + 10;

    return {
      candidate: candidate.name,
      text: template.text.replace('{n}', n),
      sentiment: template.sentiment,
      timestamp: new Date().toLocaleTimeString()
    };
  }
}

export { SentimentEngine };
