/* ============================================================================
   ILLUSTRATED INSTRUCTION SHEET MODAL
   Contains the complete rules, setup, affordability rule, and scoring guide.
   ============================================================================ */
import React from 'react';

export function RulesModal({ onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <span className="riso-badge" style={{ background: 'var(--ochre-light)' }}>
              OFFICIAL INSTRUCTION SHEET
            </span>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', marginTop: 6 }}>
              How to Play: The Convenience Trap
            </h2>
          </div>
          <button type="button" onClick={onClose} className="btn-groovy btn-sm btn-cream">
            ✕ Close
          </button>
        </div>

        <p style={{ marginTop: 12, fontSize: '0.92rem' }}>
          <strong>The Central Idea:</strong> Not every convenient choice is automatically bad—but
          individual decisions happen inside interconnected systems. Manage your own{' '}
          <strong>Budget</strong>, <strong>Time</strong>, and <strong>Comfort</strong> while
          helping the group keep three shared environmental trackers below critical stress.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 12,
            marginTop: 16,
          }}
        >
          <div className="stat-box">
            <div className="stat-label">STARTING SETUP</div>
            <ul style={{ paddingLeft: 18, fontSize: '0.83rem', marginTop: 6 }}>
              <li>4 Everyday Choice Cards per player</li>
              <li>2 Alternative Action Cards per player</li>
              <li>5 Budget, 5 Time (max 6 each)</li>
              <li>0 Comfort, 0 Stewardship</li>
              <li>All 3 shared trackers start at <strong>2</strong></li>
            </ul>
          </div>

          <div className="stat-box">
            <div className="stat-label">5-STEP ROUND STRUCTURE</div>
            <ol style={{ paddingLeft: 18, fontSize: '0.83rem', marginTop: 6 }}>
              <li><strong>Refresh:</strong> From Round 2+, gain +1 Budget & +1 Time (max 6).</li>
              <li><strong>Everyday Choice:</strong> Play 1 Choice Card (Option A or B).</li>
              <li><strong>Ecosystem Event:</strong> Draw 1 shared event card.</li>
              <li><strong>Alternative Action:</strong> Optionally play 1 Action Card (+1 Stewardship).</li>
              <li><strong>Butterfly Check:</strong> Any tracker at <strong>6+</strong> triggers a cascade!</li>
            </ol>
          </div>
        </div>

        <div
          style={{
            marginTop: 14,
            padding: 12,
            borderRadius: 14,
            background: 'var(--burnt-orange-light)',
            border: '2px solid var(--charcoal-green)',
            fontSize: '0.84rem',
          }}
        >
          <strong>Affordability Rule:</strong> If you cannot afford <em>either</em> option on your
          Choice Card, you must choose the option with the lower combined Budget + Time cost, spend
          whatever resources you have left, receive <strong>0 Comfort</strong>, and still apply the
          environmental consequences.
        </div>

        <div style={{ marginTop: 14, fontSize: '0.84rem' }}>
          <strong>Two Results at the End of Round 4 (or if any tracker hits 10):</strong>
          <ul style={{ paddingLeft: 18, marginTop: 4 }}>
            <li>
              <strong>Individual Winner:</strong> Highest <code>Comfort + Stewardship</code> (tie-breaker: most remaining Budget + Time).
            </li>
            <li>
              <strong>Collective Ecosystem Result:</strong> Determined by the highest shared tracker (0–3 Balanced, 4–5 Resilient under pressure, 6–7 Environmental stress, 8–9 Critical, 10 System breakdown).
            </li>
          </ul>
          <p style={{ marginTop: 8, fontSize: '0.76rem', opacity: 0.78 }}>
            *Note: Card numbers are game-balancing values representing relative everyday pressures, not scientific carbon/waste measurements.
          </p>
        </div>
      </div>
    </div>
  );
}