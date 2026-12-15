/* ============================================================================
   SHARED ENVIRONMENTAL TRACKERS BOARD (0–10) + BUTTERFLY EFFECT STATUS BAR
   ============================================================================ */
import React from 'react';
import { TRACKER_META, BUTTERFLY_EFFECT_CARDS } from '../data/decks.js';
import { getTrackerCondition } from '../utils/gameEngine.js';

export function TrackersBoard({ trackers, revealedButterflies = [] }) {
  return (
    <section aria-label="Shared Environmental Trackers" style={{ marginBottom: 18 }}>
      <div className="trackers-grid">
        {['W', 'E', 'R'].map((key) => {
          const meta = TRACKER_META[key];
          const val = trackers[key];
          const cond = getTrackerCondition(val);

          return (
            <div key={key} className="tracker-card">
              <div className="tracker-header">
                <div>
                  <div className="tracker-title">{meta.name}</div>
                  <div className="tracker-sub">{meta.subtitle}</div>
                </div>
                <span
                  className="riso-badge"
                  style={{
                    background:
                      cond.tone === 'good'
                        ? 'var(--moss-light)'
                        : cond.tone === 'warn'
                        ? 'var(--ochre-light)'
                        : 'var(--burnt-orange-light)',
                  }}
                >
                  {val}/10 · {cond.label}
                </span>
              </div>

              {/* 0 to 10 Track Cells */}
              <div className="tracker-steps">
                {Array.from({ length: 11 }, (_, num) => {
                  const isActive = num === val;
                  const isDanger = num >= 6;
                  return (
                    <div
                      key={num}
                      className={`tracker-cell ${isDanger ? 'danger-zone' : ''} ${
                        isActive ? `active-${key}` : ''
                      }`}
                    >
                      {num}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Butterfly Effect Threshold Strip (Face-up nearby, ready to trigger at 6+) */}
      <div
        className="riso-panel"
        style={{
          padding: '10px 16px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          background: 'var(--paper-warm)',
        }}
      >
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', fontWeight: 700 }}>
          ✿ BUTTERFLY THRESHOLDS (TRIGGER AT 6+):
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {BUTTERFLY_EFFECT_CARDS.map((bf) => {
            const active = revealedButterflies.includes(bf.id);
            return (
              <span
                key={bf.id}
                className="riso-badge"
                style={{
                  background: active ? 'var(--retro-pink)' : 'var(--paper-card)',
                  borderStyle: active ? 'solid' : 'dashed',
                }}
                title={`${bf.conditionText}: ${bf.explanation}`}
              >
                {active ? '🦋 ACTIVE:' : 'Dormant:'} {bf.title} ({bf.effectLabel})
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}