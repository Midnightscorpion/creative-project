/* ============================================================================
   POST-GAME TWO STORIES SUMMARY & GUIDED REFLECTION SCREEN
   Displays the Individual Winner, Collective Ecosystem Result, and the
   5 Post-Game Discussion Questions with exportable notes for your submission.
   ============================================================================ */
import React, { useState } from 'react';
import { REFLECTION_QUESTIONS } from '../data/decks.js';
import { computeLeaderboard, getFinalGroupVerdict } from '../utils/gameEngine.js';

export function ReflectionScreen({ gameState, onPlayAgain }) {
  const leaderboard = computeLeaderboard(gameState.players);
  const winner = leaderboard[0];
  const groupVerdict = getFinalGroupVerdict(gameState.trackers);
  const [notes, setNotes] = useState({});
  const [copied, setCopied] = useState(false);

  const handleCopySummary = () => {
    const lines = [
      'THE CONVENIENCE TRAP — PLAYTEST & REFLECTION SUMMARY',
      `Individual Winner: ${winner.name} (${winner.totalScore} pts = ${winner.comfort} Comfort + ${winner.stewardship} Stewardship)`,
      `Collective Ecosystem Result: ${groupVerdict.title} (Highest Tracker: ${groupVerdict.highest}/10 — W:${gameState.trackers.W}, E:${gameState.trackers.E}, R:${gameState.trackers.R})`,
      '',
      'POST-GAME DISCUSSION NOTES:',
      ...REFLECTION_QUESTIONS.map(
        (q, i) => `${i + 1}. ${q}\n   Answer: ${notes[i] || '(Discussed verbally)'}`
      ),
    ];
    navigator.clipboard?.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* TWO STORIES HEADER */}
      <div className="riso-panel" style={{ background: 'var(--ochre-light)' }}>
        <span className="riso-badge">GAME COMPLETE · TWO STORIES</span>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', marginTop: 8 }}>
          Every Choice Had a Cost. Here Is Who Paid It.
        </h2>
        <p style={{ maxWidth: 720, marginTop: 6 }}>
          Notice how the individual scoreboard and the shared ecosystem can tell two completely
          different stories.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: 16,
            marginTop: 18,
          }}
        >
          {/* Story 1: Individual Result */}
          <div className="riso-panel" style={{ background: 'var(--paper-card)' }}>
            <div className="stat-label">1. INDIVIDUAL RESULT</div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem', margin: '6px 0' }}>
              🏆 {winner.name} Wins ({winner.totalScore} pts)
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
              {leaderboard.map((p, idx) => (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '6px 10px',
                    borderRadius: 10,
                    background: idx === 0 ? 'var(--ochre-light)' : 'var(--paper-cream)',
                    border: '1.5px solid var(--charcoal-green)',
                    fontSize: '0.84rem',
                  }}
                >
                  <strong>
                    #{idx + 1} {p.name}
                  </strong>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>
                    {p.totalScore} pts ({p.comfort}C + {p.stewardship}S | {p.tieBreaker} left)
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Story 2: Collective Result */}
          <div className="riso-panel" style={{ background: 'var(--paper-card)' }}>
            <div className="stat-label">2. COLLECTIVE ECOSYSTEM RESULT</div>
            <h3
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.45rem',
                margin: '6px 0',
                color:
                  groupVerdict.tone === 'good'
                    ? 'var(--moss)'
                    : 'var(--burnt-orange)',
              }}
            >
              🌿 {groupVerdict.title} (Peak: {groupVerdict.highest}/10)
            </h3>
            <p style={{ fontSize: '0.88rem' }}>{groupVerdict.summary}</p>
            <div className="pill-row" style={{ marginTop: 12 }}>
              <span className="pill-chip">Waste: {gameState.trackers.W}/10</span>
              <span className="pill-chip">Emissions: {gameState.trackers.E}/10</span>
              <span className="pill-chip">Resource Pressure: {gameState.trackers.R}/10</span>
            </div>
          </div>
        </div>
      </div>

      {/* 5 POST-GAME REFLECTION PROMPTS */}
      <div className="riso-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <span className="riso-badge" style={{ background: 'var(--moss-light)' }}>
              POST-GAME REFLECTION
            </span>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', marginTop: 6 }}>
              5 Questions for Group Discussion
            </h3>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" onClick={handleCopySummary} className="btn-groovy btn-sm btn-cream">
              {copied ? '✓ Copied to Clipboard!' : '📋 Copy Playtest Report'}
            </button>
            <button type="button" onClick={onPlayAgain} className="btn-groovy btn-sm btn-moss">
              ↻ Play Again
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 12, marginTop: 16 }}>
          {REFLECTION_QUESTIONS.map((question, idx) => (
            <div key={idx} className="stat-box">
              <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                {idx + 1}. {question}
              </div>
              <input
                type="text"
                placeholder="Optional: jot down your group's takeaway here..."
                value={notes[idx] || ''}
                onChange={(e) => setNotes({ ...notes, [idx]: e.target.value })}
                style={{
                  width: '100%',
                  marginTop: 8,
                  padding: '8px 12px',
                  borderRadius: 10,
                  border: '1.5px solid var(--charcoal-green)',
                  background: 'var(--paper-card)',
                  fontSize: '0.84rem',
                }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}