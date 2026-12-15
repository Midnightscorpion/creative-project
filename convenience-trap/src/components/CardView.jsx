/* ============================================================================
   UNIFIED RISOGRAPH + 70S EDITORIAL GAME CARD COMPONENT
   Renders all 4 decks with consistent category headers, botanical-meets-receipt
   art frames, separated Option A / Option B choices, and barcode footers.
   ============================================================================ */
import React from 'react';
import { CardIllustration } from './BotanicalArt.jsx';
import { evaluateChoiceAffordability } from '../utils/gameEngine.js';

function formatDeltaList(obj = {}) {
  const parts = [];
  if (obj.W) parts.push(`Waste ${obj.W > 0 ? `+${obj.W}` : obj.W}`);
  if (obj.E) parts.push(`Emissions ${obj.E > 0 ? `+${obj.E}` : obj.E}`);
  if (obj.R) parts.push(`Resource ${obj.R > 0 ? `+${obj.R}` : obj.R}`);
  return parts.length ? parts : ['Zero Added Impact'];
}

// ----------------------------------------------------------------------------
// 1. EVERYDAY CHOICE CARD (Deck A)
// ----------------------------------------------------------------------------
export function EverydayChoiceCard({
  card,
  player,
  selectedOption = null,
  onSelectOption = null,
  disabled = false,
}) {
  const afford = player
    ? evaluateChoiceAffordability(player, card)
    : { constrained: false, canAffordA: true, canAffordB: true, forcedOption: null };

  const renderOption = (key, opt, canAfford) => {
    const isPicked = selectedOption === key;
    const lockedByConstraint =
      afford.constrained && afford.forcedOption && afford.forcedOption !== key;
    const lockedByNormalRules = !afford.constrained && !canAfford;
    const isDisabled = disabled || !onSelectOption || lockedByConstraint || lockedByNormalRules;

    return (
      <button
        type="button"
        disabled={isDisabled}
        onClick={() => onSelectOption && onSelectOption(card.id, key)}
        className={`choice-option-btn ${isPicked ? 'picked' : ''}`}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <strong style={{ fontSize: '0.86rem' }}>
            Option {key}: {opt.label}
          </strong>
          {isPicked && <span className="pill-chip">SELECTED</span>}
        </div>
        <div style={{ fontSize: '0.76rem', opacity: 0.88, marginTop: 2 }}>{opt.detail}</div>

        {/* Resource Cost + Comfort + Environmental Consequences */}
        <div className="pill-row">
          <span className="pill-chip cost">
            Cost: {opt.cost.B}B · {opt.cost.T}T
          </span>
          <span className="pill-chip comfort">
            +{afford.constrained ? 0 : opt.comfort} Comfort
          </span>
          {formatDeltaList(opt.impact).map((txt) => (
            <span
              key={txt}
              className={`pill-chip ${txt.includes('+') ? 'impact-bad' : 'impact-good'}`}
            >
              {txt}
            </span>
          ))}
        </div>
      </button>
    );
  };

  return (
    <article className={`game-card card-cat-choice ${selectedOption ? 'selected' : ''}`}>
      <div>
        <div className="card-receipt-top">
          <span>◈ EVERYDAY CHOICE</span>
          <span>{card.tag}</span>
        </div>
        <h3 className="card-title">{card.title}</h3>
        <div className="card-art-frame">
          <CardIllustration artKey={card.art} category="choice" />
        </div>
        <p className="card-situation">{card.situation}</p>

        {afford.constrained && (
          <div
            style={{
              margin: '0 12px 8px',
              padding: '6px 10px',
              borderRadius: 10,
              background: '#FAE1D9',
              border: '1.5px solid #D95D39',
              fontSize: '0.73rem',
              fontWeight: 600,
            }}
          >
            ⚠️ Constrained resources: Must pick lowest combined cost, spend remaining B/T, gain 0
            Comfort, environmental impacts still apply.
          </div>
        )}
      </div>

      <div>
        <div className="choice-options-stack">
          {renderOption('A', card.optionA, afford.canAffordA)}
          {renderOption('B', card.optionB, afford.canAffordB)}
        </div>
        <div className="card-footer-barcode">
          <span>CARD #{card.id}</span>
          <span>TWO SIDES OF CHOICE</span>
        </div>
      </div>
    </article>
  );
}

// ----------------------------------------------------------------------------
// 2. ALTERNATIVE ACTION CARD (Deck B)
// ----------------------------------------------------------------------------
export function AlternativeActionCard({
  card,
  player,
  selected = false,
  onSelect = null,
  disabled = false,
}) {
  const canAfford = player ? player.budget >= card.cost.B && player.time >= card.cost.T : true;

  return (
    <article
      className={`game-card card-cat-action ${selected ? 'selected' : ''}`}
      style={{ opacity: card.used ? 0.5 : 1 }}
    >
      <div>
        <div className="card-receipt-top">
          <span>✦ ALTERNATIVE ACTION</span>
          <span>#{card.code}</span>
        </div>
        <h3 className="card-title">{card.title}</h3>
        <div className="card-art-frame">
          <CardIllustration artKey={card.art} category="action" />
        </div>
        <p className="card-situation">{card.text}</p>
      </div>

      <div>
        <div style={{ padding: '0 14px 12px' }}>
          <div className="pill-row">
            <span className="pill-chip cost">
              Cost: {card.cost.B ? `${card.cost.B}B ` : ''}
              {card.cost.T ? `${card.cost.T}T` : ''}
            </span>
            <span className="pill-chip comfort">+1 Stewardship</span>
            {formatDeltaList(card.effect).map((txt) => (
              <span key={txt} className="pill-chip impact-good">
                {txt}
              </span>
            ))}
          </div>

          {onSelect && !card.used && (
            <button
              type="button"
              disabled={disabled || !canAfford}
              onClick={() => onSelect(card.id)}
              className={`btn-groovy btn-sm ${selected ? 'btn-orange' : 'btn-moss'}`}
              style={{ width: '100%', marginTop: 10 }}
            >
              {!canAfford
                ? 'Insufficient Budget / Time'
                : selected
                ? '✓ Action Queued (Click to Cancel)'
                : 'Play Action Card'}
            </button>
          )}
          {card.used && (
            <div style={{ marginTop: 8, fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
              ✓ USED IN EARLIER ROUND
            </div>
          )}
        </div>
        <div className="card-footer-barcode">
          <span>STEWARDSHIP +1</span>
          <span>ONCE PER GAME</span>
        </div>
      </div>
    </article>
  );
}

// ----------------------------------------------------------------------------
// 3. ECOSYSTEM EVENT CARD (Deck C) & BUTTERFLY EFFECT CARD (Deck D)
// ----------------------------------------------------------------------------
export function EventOrButterflyCard({ card, type = 'event' }) {
  const isButterfly = type === 'butterfly';
  return (
    <article className={`game-card ${isButterfly ? 'card-cat-butterfly' : 'card-cat-event'}`}>
      <div>
        <div className="card-receipt-top">
          <span>{isButterfly ? '✿ BUTTERFLY EFFECT' : '☁ ECOSYSTEM EVENT'}</span>
          <span>{card.id}</span>
        </div>
        <h3 className="card-title">{card.title}</h3>
        <div className="card-art-frame">
          <CardIllustration artKey={card.art} category={isButterfly ? 'butterfly' : 'event'} />
        </div>
        {isButterfly && (
          <div style={{ padding: '4px 14px 0', fontSize: '0.75rem', fontWeight: 700, color: '#D95D39' }}>
            Trigger: {card.conditionText}
          </div>
        )}
        <p className="card-situation">{card.explanation || card.text}</p>
      </div>

      <div>
        <div style={{ padding: '0 14px 12px' }}>
          <div className="pill-row">
            {isButterfly ? (
              <span className="pill-chip impact-bad">{card.effectLabel}</span>
            ) : (
              formatDeltaList(card.effect).map((txt) => (
                <span
                  key={txt}
                  className={`pill-chip ${txt.includes('+') ? 'impact-bad' : 'impact-good'}`}
                >
                  {txt}
                </span>
              ))
            )}
          </div>
        </div>
        <div className="card-footer-barcode">
          <span>{isButterfly ? 'SYSTEM CASCADE' : 'SHARED GROUP IMPACT'}</span>
          <span>{isButterfly ? 'TRIGGERS ONCE' : 'ROUND EVENT'}</span>
        </div>
      </div>
    </article>
  );
}