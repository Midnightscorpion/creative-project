/* ============================================================================
   PURE GAME ENGINE & RULES RESOLVER
   Implements all setup, affordability rules, tracker clamping, butterfly cascade
   triggers, AI bot strategy, and final "Two Stories" scoring.
   ============================================================================ */
import {
  EVERYDAY_CHOICE_DECK,
  ALTERNATIVE_ACTION_BASE,
  ECOSYSTEM_EVENT_DECK,
  BUTTERFLY_EFFECT_CARDS,
} from '../data/decks.js';

export const TOTAL_ROUNDS = 4;

// Fisher-Yates shuffle
export function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Clamp tracker between 0 and 10
export function clampTracker(val) {
  return Math.max(0, Math.min(10, val));
}

// Apply delta object { W, E, R } to trackers
export function applyTrackerDelta(trackers, delta = {}) {
  return {
    W: clampTracker(trackers.W + (delta.W || 0)),
    E: clampTracker(trackers.E + (delta.E || 0)),
    R: clampTracker(trackers.R + (delta.R || 0)),
  };
}

// Check if any tracker reached 10 (System Breakdown)
export function hasSystemBreakdown(trackers) {
  return trackers.W >= 10 || trackers.E >= 10 || trackers.R >= 10;
}

// Environmental threshold label for live tracker display
export function getTrackerCondition(val) {
  if (val <= 5) return { label: 'Relatively resilient', tone: 'good' };
  if (val <= 7) return { label: 'Under pressure', tone: 'warn' };
  if (val <= 9) return { label: 'Critical', tone: 'danger' };
  return { label: 'System breakdown', tone: 'breakdown' };
}

// Final group verdict based on highest tracker
export function getFinalGroupVerdict(trackers) {
  const highest = Math.max(trackers.W, trackers.E, trackers.R);
  if (highest <= 3) {
    return {
      highest,
      title: 'Balanced Ecosystem',
      summary: 'Collective stewardship kept environmental stress low across all three systems.',
      tone: 'good',
    };
  }
  if (highest <= 5) {
    return {
      highest,
      title: 'Resilient, but Under Pressure',
      summary: 'The shared ecosystem held steady, though warning signs of everyday consumption appeared.',
      tone: 'good',
    };
  }
  if (highest <= 7) {
    return {
      highest,
      title: 'Environmental Stress',
      summary: 'Convenience choices pushed shared systems past their comfort zone, triggering ripple effects.',
      tone: 'warn',
    };
  }
  if (highest <= 9) {
    return {
      highest,
      title: 'Critical Condition',
      summary: 'Personal comfort came at a steep ecological price—habitats and infrastructure are strained.',
      tone: 'danger',
    };
  }
  return {
    highest,
    title: 'System Breakdown',
    summary: 'At least one environmental boundary hit 10/10, forcing an early end to the game.',
    tone: 'breakdown',
  };
}

// ----------------------------------------------------------------------------
// AFFORDABILITY RULE CHECKER
// Rule: If a player cannot afford either option on their Choice Card:
// - Must choose the option with the lower combined Budget + Time cost
// - Spend whatever resources they have left
// - Receive 0 Comfort for that choice
// - Environmental consequences still apply
// ----------------------------------------------------------------------------
export function evaluateChoiceAffordability(player, card) {
  const canAffordA = player.budget >= card.optionA.cost.B && player.time >= card.optionA.cost.T;
  const canAffordB = player.budget >= card.optionB.cost.B && player.time >= card.optionB.cost.T;

  if (canAffordA || canAffordB) {
    return {
      constrained: false,
      canAffordA,
      canAffordB,
      forcedOption: null,
    };
  }

  const combinedA = card.optionA.cost.B + card.optionA.cost.T;
  const combinedB = card.optionB.cost.B + card.optionB.cost.T;

  let forcedOption = null;
  if (combinedA < combinedB) forcedOption = 'A';
  else if (combinedB < combinedA) forcedOption = 'B';
  // If tied, player may pick either A or B under constrained rules

  return {
    constrained: true,
    canAffordA: false,
    canAffordB: false,
    forcedOption,
  };
}

// ----------------------------------------------------------------------------
// INITIALIZE A NEW GAME STATE
// ----------------------------------------------------------------------------
export function createInitialGameState(playerConfigs) {
  const choiceDeck = shuffle(EVERYDAY_CHOICE_DECK);

  // Use all 8 unique Alternative Action cards; if 5 players, add 2 staple copies (02 & 08)
  let actionPool = [...ALTERNATIVE_ACTION_BASE];
  if (playerConfigs.length === 5) {
    actionPool.push(
      { ...ALTERNATIVE_ACTION_BASE[1], id: 'B02-COPY' },
      { ...ALTERNATIVE_ACTION_BASE[7], id: 'B08-COPY' }
    );
  }
  const actionDeck = shuffle(actionPool);
  const eventDeck = shuffle(ECOSYSTEM_EVENT_DECK).slice(0, TOTAL_ROUNDS);

  const players = playerConfigs.map((cfg, idx) => ({
    id: cfg.id || `p-${idx + 1}`,
    name: cfg.name.trim() || `Player ${idx + 1}`,
    isBot: Boolean(cfg.isBot),
    budget: 5,
    time: 5,
    comfort: 0,
    stewardship: 0,
    choiceHand: choiceDeck.slice(idx * 4, idx * 4 + 4),
    actionHand: actionDeck.slice(idx * 2, idx * 2 + 2).map((c) => ({ ...c, used: false })),
    roundRecord: [], // [{ round, cardTitle, optionKey, optionLabel, comfortGained, constrained, actionPlayed }]
  }));

  return {
    phase: 'PLAYING', // 'LOBBY' | 'PLAYING' | 'GAME_OVER'
    round: 1,
    step: 'CHOICE', // 'CHOICE' | 'CHOICE_REVEAL' | 'EVENT' | 'ACTION' | 'BUTTERFLY'
    trackers: { W: 2, E: 2, R: 2 },
    players,
    eventDeck,
    activeEvent: null,
    revealedButterflies: [], // Array of butterfly IDs revealed so far
    newlyTriggeredButterflies: [], // Triggered during current round
    pendingChoices: {}, // { [playerId]: { cardId, optionKey } }
    pendingActions: {}, // { [playerId]: actionCardId | 'PASS' }
    activePlayerIndex: 0, // Used for local Pass-and-Play turn order
    log: ['Game started! All shared environmental trackers begin at 2.'],
  };
}

// ----------------------------------------------------------------------------
// AI BOT DECISION HELPERS
// Bots play realistically: balancing personal comfort with eco-awareness
// when trackers climb above 5!
// ----------------------------------------------------------------------------
export function chooseBotEverydayOption(botPlayer, trackers) {
  const card = botPlayer.choiceHand[0];
  const afford = evaluateChoiceAffordability(botPlayer, card);
  const maxTracker = Math.max(trackers.W, trackers.E, trackers.R);

  if (afford.constrained) {
    return {
      cardId: card.id,
      optionKey: afford.forcedOption || 'B',
    };
  }

  // If trackers are getting high (>= 6) and Bot can afford Option B, 75% chance Bot plays eco-friendly
  if (afford.canAffordB && maxTracker >= 6 && Math.random() < 0.75) {
    return { cardId: card.id, optionKey: 'B' };
  }
  // Otherwise if Bot can afford A and wants Comfort, 60% chance Option A
  if (afford.canAffordA && (!afford.canAffordB || Math.random() < 0.6)) {
    return { cardId: card.id, optionKey: 'A' };
  }
  return {
    cardId: card.id,
    optionKey: afford.canAffordB ? 'B' : 'A',
  };
}

export function chooseBotAlternativeAction(botPlayer, trackers) {
  const usable = botPlayer.actionHand.filter(
    (c) => !c.used && botPlayer.budget >= c.cost.B && botPlayer.time >= c.cost.T
  );
  if (usable.length === 0) return 'PASS';

  const maxTracker = Math.max(trackers.W, trackers.E, trackers.R);
  // Bots play an action card if any tracker >= 4 or in Round 4 for +1 Stewardship
  if (maxTracker >= 4 || botPlayer.choiceHand.length === 0) {
    // Pick the card that reduces the highest tracker
    usable.sort((a, b) => {
      const scoreCard = (c) =>
        (trackers.W >= 4 ? Math.abs(c.effect.W || 0) : 0) +
        (trackers.E >= 4 ? Math.abs(c.effect.E || 0) : 0) +
        (trackers.R >= 4 ? Math.abs(c.effect.R || 0) : 0);
      return scoreCard(b) - scoreCard(a);
    });
    return usable[0].id;
  }
  return 'PASS';
}

// ----------------------------------------------------------------------------
// RESOLVE STEP 2: ALL EVERYDAY CHOICES SIMULTANEOUSLY
// ----------------------------------------------------------------------------
export function resolveAllChoices(state) {
  let nextTrackers = { ...state.trackers };
  const newLogs = [];

  const updatedPlayers = state.players.map((p) => {
    const pick = state.pendingChoices[p.id];
    const card = p.choiceHand.find((c) => c.id === pick.cardId) || p.choiceHand[0];
    const afford = evaluateChoiceAffordability(p, card);

    let optionKey = pick.optionKey;
    if (afford.constrained && afford.forcedOption) {
      optionKey = afford.forcedOption;
    }

    const chosen = optionKey === 'A' ? card.optionA : card.optionB;
    const isConstrained = afford.constrained;

    // Spend exact cost if affordable, or spend whatever resources remain if constrained
    const nextBudget = isConstrained ? 0 : Math.max(0, p.budget - chosen.cost.B);
    const nextTime = isConstrained ? 0 : Math.max(0, p.time - chosen.cost.T);
    const comfortGained = isConstrained ? 0 : chosen.comfort;

    nextTrackers = applyTrackerDelta(nextTrackers, chosen.impact);

    newLogs.push(
      `${p.name} chose "${chosen.label}" (${card.title})${
        isConstrained ? ' [Constrained: 0 Comfort]' : ` (+${comfortGained} Comfort)`
      }.`
    );

    return {
      ...p,
      budget: nextBudget,
      time: nextTime,
      comfort: p.comfort + comfortGained,
      choiceHand: p.choiceHand.filter((c) => c.id !== card.id),
      roundRecord: [
        ...p.roundRecord,
        {
          round: state.round,
          cardTitle: card.title,
          optionKey,
          optionLabel: chosen.label,
          comfortGained,
          constrained: isConstrained,
          actionPlayed: null,
        },
      ],
    };
  });

  return {
    ...state,
    step: 'CHOICE_REVEAL',
    trackers: nextTrackers,
    players: updatedPlayers,
    log: [...newLogs, ...state.log],
  };
}

// ----------------------------------------------------------------------------
// RESOLVE STEP 3: DRAW ECOSYSTEM EVENT CARD
// ----------------------------------------------------------------------------
export function resolveEcosystemEvent(state) {
  const eventCard = state.eventDeck[state.round - 1];
  const nextTrackers = applyTrackerDelta(state.trackers, eventCard.effect);

  return {
    ...state,
    step: 'EVENT',
    activeEvent: eventCard,
    trackers: nextTrackers,
    pendingActions: {},
    activePlayerIndex: 0,
    log: [`Ecosystem Event: "${eventCard.title}" resolved.`, ...state.log],
  };
}

// ----------------------------------------------------------------------------
// RESOLVE STEP 4: ALL ALTERNATIVE ACTIONS
// ----------------------------------------------------------------------------
export function resolveAllActions(state) {
  let nextTrackers = { ...state.trackers };
  const newLogs = [];

  const updatedPlayers = state.players.map((p) => {
    const actionId = state.pendingActions[p.id];
    if (!actionId || actionId === 'PASS') {
      newLogs.push(`${p.name} saved their Alternative Action cards.`);
      return p;
    }

    const actionCard = p.actionHand.find((c) => c.id === actionId);
    if (
      !actionCard ||
      actionCard.used ||
      p.budget < actionCard.cost.B ||
      p.time < actionCard.cost.T
    ) {
      return p;
    }

    nextTrackers = applyTrackerDelta(nextTrackers, actionCard.effect);
    newLogs.push(`${p.name} played "${actionCard.title}" (+1 Stewardship).`);

    // Update current round record checkbox
    const updatedRecord = p.roundRecord.map((rec) =>
      rec.round === state.round ? { ...rec, actionPlayed: actionCard.title } : rec
    );

    return {
      ...p,
      budget: p.budget - actionCard.cost.B,
      time: p.time - actionCard.cost.T,
      stewardship: p.stewardship + actionCard.stewardship,
      actionHand: p.actionHand.map((c) => (c.id === actionId ? { ...c, used: true } : c)),
      roundRecord: updatedRecord,
    };
  });

  // Now check Step 5: Butterfly Effects in strict order!
  let trackersAfterButterfly = { ...nextTrackers };
  let playersAfterButterfly = [...updatedPlayers];
  const revealedIds = [...state.revealedButterflies];
  const newlyTriggered = [];

  for (const bf of BUTTERFLY_EFFECT_CARDS) {
    if (revealedIds.includes(bf.id)) continue;

    let conditionMet = false;
    if (bf.triggerKey === 'W' && trackersAfterButterfly.W >= 6) conditionMet = true;
    if (bf.triggerKey === 'E' && trackersAfterButterfly.E >= 6) conditionMet = true;
    if (bf.triggerKey === 'R' && trackersAfterButterfly.R >= 6) conditionMet = true;
    if (bf.triggerKey === 'COMPOUND') {
      const countOver6 = [
        trackersAfterButterfly.W >= 6,
        trackersAfterButterfly.E >= 6,
        trackersAfterButterfly.R >= 6,
      ].filter(Boolean).length;
      if (countOver6 >= 2) conditionMet = true;
    }

    if (conditionMet) {
      revealedIds.push(bf.id);
      newlyTriggered.push(bf);
      trackersAfterButterfly = applyTrackerDelta(trackersAfterButterfly, bf.effect);

      if (bf.playerTimePenalty) {
        playersAfterButterfly = playersAfterButterfly.map((pl) => ({
          ...pl,
          time: Math.max(0, pl.time - bf.playerTimePenalty),
        }));
      }
      newLogs.push(`🦋 BUTTERFLY EFFECT TRIGGERED: "${bf.title}" (${bf.effectLabel})!`);
    }
  }

  return {
    ...state,
    step: 'BUTTERFLY',
    trackers: trackersAfterButterfly,
    players: playersAfterButterfly,
    revealedButterflies: revealedIds,
    newlyTriggeredButterflies: newlyTriggered,
    log: [...newLogs, ...state.log],
  };
}

// ----------------------------------------------------------------------------
// ADVANCE TO NEXT ROUND (WITH RESOURCE REFRESH) OR END GAME
// ----------------------------------------------------------------------------
export function advanceRoundOrFinish(state) {
  const breakdown = hasSystemBreakdown(state.trackers);
  if (breakdown || state.round >= TOTAL_ROUNDS) {
    return {
      ...state,
      phase: 'GAME_OVER',
      log: [
        breakdown
          ? '⚠️ A tracker reached 10 — System Breakdown! Game ended.'
          : '🏁 Round 4 complete! Calculating final individual and ecological scores.',
        ...state.log,
      ],
    };
  }

  // Step 1 of next round: Refresh resources (+1 B and +1 T, up to max 6 each)
  const nextRound = state.round + 1;
  const refreshedPlayers = state.players.map((p) => ({
    ...p,
    budget: Math.min(6, p.budget + 1),
    time: Math.min(6, p.time + 1),
  }));

  return {
    ...state,
    round: nextRound,
    step: 'CHOICE',
    activeEvent: null,
    newlyTriggeredButterflies: [],
    pendingChoices: {},
    pendingActions: {},
    activePlayerIndex: 0,
    players: refreshedPlayers,
    log: [`Round ${nextRound} started! Players refreshed +1 Budget & +1 Time (max 6).`, ...state.log],
  };
}

// ----------------------------------------------------------------------------
// COMPUTE INDIVIDUAL LEADERBOARD (WITH TIE-BREAKER)
// ----------------------------------------------------------------------------
export function computeLeaderboard(players) {
  return [...players]
    .map((p) => ({
      ...p,
      totalScore: p.comfort + p.stewardship,
      tieBreaker: p.budget + p.time,
    }))
    .sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      return b.tieBreaker - a.tieBreaker;
    });
}