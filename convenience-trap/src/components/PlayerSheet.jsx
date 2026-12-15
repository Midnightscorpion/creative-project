/* ============================================================================
   DIGITAL PLAYER SHEET
   Mirrors your reference player sheet: Budget /6, Time /6, Comfort,
   Stewardship, Round 1–4 Record Table, and Live Score.
   ============================================================================ */
import React from 'react';

export function PlayerSheet({ player, allPlayers = [], currentRound = 1 }) {
  if (!player) return null;

  return (
    <aside className="riso-panel" aria-label="Player Sheet">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <span className="riso-badge" style={{ marginBottom: 6 }}>
            PLAYER SHEET
          </span>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}>
            {player.name} {player.isBot ? '🤖' : ''}
          </h2>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="stat-label">TOTAL SCORE</div>
          <div className="stat-value" style={{ color: 'var(--burnt-orange)' }}>
            {player.comfort + player.stewardship}
          </div>
        </div>
      </div>

      {/* 4 Core Resource & Score Boxes */}
      <div className="player-sheet-stats">
        <div className="stat-box">
          <div className="stat-label">BUDGET</div>
          <div className="stat-value">{player.budget} / 6</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">TIME</div>
          <div className="stat-value">{player.time} / 6</div>
        </div>
        <div className="stat-box" style={{ background: 'var(--ochre-light)' }}>
          <div className="stat-label">COMFORT</div>
          <div className="stat-value">{player.comfort}</div>
        </div>
        <div className="stat-box" style={{ background: 'var(--moss-light)' }}>
          <div className="stat-label">STEWARDSHIP</div>
          <div className="stat-value">{player.stewardship}</div>
        </div>
      </div>

      {/* Round Record Table (Rounds 1–4) */}
      <div style={{ marginTop: 14 }}>
        <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>Round Record</div>
        <table className="record-table">
          <thead>
            <tr>
              <th>Rd</th>
              <th>Choice</th>
              <th>Comf</th>
              <th>Action?</th>
            </tr>
          </thead>
          <tbody>
            {[1, 2, 3, 4].map((rNum) => {
              const rec = player.roundRecord.find((item) => item.round === rNum);
              return (
                <tr
                  key={rNum}
                  style={{
                    background: rNum === currentRound ? 'rgba(216, 154, 60, 0.14)' : 'transparent',
                  }}
                >
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{rNum}</td>
                  <td>
                    {rec ? (
                      <span>
                        Opt {rec.optionKey}: {rec.optionLabel}
                      </span>
                    ) : (
                      <span style={{ opacity: 0.4 }}>———</span>
                    )}
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>
                    {rec ? `+${rec.comfortGained}` : '—'}
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>
                    {rec ? (rec.actionPlayed ? '☑ Yes' : '☐ No') : '☐'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Other Players Quick Standings */}
      {allPlayers.length > 1 && (
        <div style={{ marginTop: 16, paddingTop: 12, borderTop: '2px dashed var(--charcoal-green)' }}>
          <div className="stat-label" style={{ marginBottom: 6 }}>
            TABLE STANDINGS
          </div>
          {allPlayers.map((pl) => (
            <div
              key={pl.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.8rem',
                padding: '4px 0',
                fontWeight: pl.id === player.id ? 700 : 400,
              }}
            >
              <span>
                {pl.name} {pl.isBot ? '🤖' : ''}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>
                {pl.comfort + pl.stewardship} pts ({pl.budget}B/{pl.time}T)
              </span>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}