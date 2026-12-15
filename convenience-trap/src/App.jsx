/* ============================================================================
   MAIN APPLICATION SHELL & MULTIPLAYER ORCHESTRATOR
   Supports:
   - Option A: Local Table (Solo vs AI Bots + Pass-and-Play with privacy curtain)
   - Option B: Multi-Device Online Room Mode (via WebSocket Room Code)
   ============================================================================ */
import React, { useState, useEffect, useRef } from 'react';
import {
  createInitialGameState,
  resolveAllChoices,
  resolveEcosystemEvent,
  resolveAllActions,
  advanceRoundOrFinish,
  chooseBotEverydayOption,
  chooseBotAlternativeAction,
  evaluateChoiceAffordability,
} from './utils/gameEngine.js';
import { soundEngine } from './utils/soundEngine.js';
import { BrandGlobeEmblem } from './components/BotanicalArt.jsx';
import { TrackersBoard } from './components/TrackersBoard.jsx';
import { PlayerSheet } from './components/PlayerSheet.jsx';
import {
  EverydayChoiceCard,
  AlternativeActionCard,
  EventOrButterflyCard,
} from './components/CardView.jsx';
import { RulesModal } from './components/RulesModal.jsx';
import { ReflectionScreen } from './components/ReflectionScreen.jsx';

const STEP_LABELS = [
  { id: 'CHOICE', label: '1–2. Everyday Choice' },
  { id: 'CHOICE_REVEAL', label: 'Reveal Choices' },
  { id: 'EVENT', label: '3. Ecosystem Event' },
  { id: 'ACTION', label: '4. Alternative Action' },
  { id: 'BUTTERFLY', label: '5. Butterfly Check' },
];

export default function App() {
  // --------------------------------------------------------------------------
  // SECTION 1: LOBBY & MULTIPLAYER STATE
  // --------------------------------------------------------------------------
  const [modeTab, setModeTab] = useState('LOCAL'); // 'LOCAL' | 'ONLINE'
  const [localSeats, setLocalSeats] = useState([
    { id: 'p-1', name: 'You', isBot: false },
    { id: 'p-2', name: 'Aarav (Bot)', isBot: true },
    { id: 'p-3', name: 'Meera (Bot)', isBot: true },
  ]);

  // Online Room Mode state
  const wsRef = useRef(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [onlineName, setOnlineName] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [myOnlinePlayerId, setMyOnlinePlayerId] = useState('');
  const [onlineError, setOnlineError] = useState('');

  // Core Game State & UI Controls
  const [gameState, setGameState] = useState(null);
  const [privacyReady, setPrivacyReady] = useState(false); // For multi-human Pass-and-Play
  const [selectedChoiceCard, setSelectedChoiceCard] = useState(null);
  const [selectedChoiceOption, setSelectedChoiceOption] = useState(null);
  const [selectedActionCard, setSelectedActionCard] = useState(null);
  const [showRules, setShowRules] = useState(false);
  const [muted, setMuted] = useState(false);

  // --------------------------------------------------------------------------
  // SECTION 2: WEBSOCKET CONNECTION FOR ONLINE ROOM MODE (OPTION B)
  // --------------------------------------------------------------------------
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const host = window.location.hostname || 'localhost';
    const ws = new WebSocket(`${protocol}://${host}:8080`);
    wsRef.current = ws;

    ws.onopen = () => setWsConnected(true);
    ws.onclose = () => setWsConnected(false);
    ws.onerror = () => setWsConnected(false);

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === 'ROOM_CREATED' || msg.type === 'ROOM_JOINED') {
        setRoomCode(msg.roomCode);
        setGameState(msg.state);
        setOnlineError('');
      }
      if (msg.type === 'STATE_UPDATED') {
        setGameState(msg.state);
      }
      if (msg.type === 'ERROR') {
        setOnlineError(msg.message);
      }
    };

    return () => ws.close();
  }, []);

  const syncOnlineState = (nextState) => {
    setGameState(nextState);
    if (roomCode && wsRef.current?.readyState === 1) {
      wsRef.current.send(JSON.stringify({ type: 'SYNC_STATE', roomCode, state: nextState }));
    }
  };

  // --------------------------------------------------------------------------
  // SECTION 3: LOBBY SEAT MANAGEMENT (2–5 PLAYERS)
  // --------------------------------------------------------------------------
  const addLocalSeat = (isBot) => {
    if (localSeats.length >= 5) return;
    const num = localSeats.length + 1;
    const botNames = ['Kabir (Bot)', 'Diya (Bot)', 'Rohan (Bot)', 'Tara (Bot)'];
    const name = isBot ? botNames[(num - 2) % botNames.length] : `Player ${num}`;
    setLocalSeats([...localSeats, { id: `p-${Date.now()}`, name, isBot }]);
  };

  const removeLocalSeat = (id) => {
    if (localSeats.length <= 2) return;
    setLocalSeats(localSeats.filter((s) => s.id !== id));
  };

  const startLocalGame = () => {
    soundEngine.playCardFlip();
    const initial = createInitialGameState(localSeats);
    setRoomCode('');
    setGameState(initial);
    setPrivacyReady(false);
    setSelectedChoiceCard(null);
    setSelectedChoiceOption(null);
  };

  const createOnlineRoom = () => {
    if (!wsConnected) return;
    const hostId = `p-${Date.now()}`;
    setMyOnlinePlayerId(hostId);
    const lobbyState = {
      phase: 'LOBBY',
      players: [{ id: hostId, name: onlineName.trim() || 'Host', isBot: false }],
    };
    wsRef.current.send(JSON.stringify({ type: 'CREATE_ROOM', initialState: lobbyState }));
  };

  const joinOnlineRoom = () => {
    if (!wsConnected || !joinCodeInput.trim()) return;
    const joinId = `p-${Date.now()}`;
    setMyOnlinePlayerId(joinId);
    wsRef.current.send(
      JSON.stringify({ type: 'JOIN_ROOM', roomCode: joinCodeInput.trim().toUpperCase() })
    );
  };

  // Register joined player into online lobby state once ROOM_JOINED arrives
  useEffect(() => {
    if (
      roomCode &&
      gameState?.phase === 'LOBBY' &&
      myOnlinePlayerId &&
      !gameState.players.some((p) => p.id === myOnlinePlayerId)
    ) {
      const updated = {
        ...gameState,
        players: [
          ...gameState.players,
          { id: myOnlinePlayerId, name: onlineName.trim() || 'Player', isBot: false },
        ],
      };
      syncOnlineState(updated);
    }
  }, [roomCode, gameState, myOnlinePlayerId]);

  // --------------------------------------------------------------------------
  // SECTION 4: TURN RESOLUTION HANDLERS
  // --------------------------------------------------------------------------
  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  // Determine which player is currently acting on this screen
  const getActiveHumanPlayer = () => {
    if (!gameState || gameState.phase !== 'PLAYING') return null;
    if (roomCode) {
      return gameState.players.find((p) => p.id === myOnlinePlayerId) || gameState.players[0];
    }
    const humanPlayers = gameState.players.filter((p) => !p.isBot);
    return humanPlayers[gameState.activePlayerIndex] || humanPlayers[0];
  };

  const humanPlayersCount = gameState?.players?.filter((p) => !p.isBot).length || 0;
  const needsPrivacyCurtain = !roomCode && humanPlayersCount > 1 && !privacyReady;

  // Lock in Everyday Choice for active human player
  const handleConfirmChoice = () => {
    if (!selectedChoiceCard || !selectedChoiceOption) return;
    soundEngine.playStamp();

    const activePlayer = getActiveHumanPlayer();
    const nextPending = {
      ...gameState.pendingChoices,
      [activePlayer.id]: { cardId: selectedChoiceCard, optionKey: selectedChoiceOption },
    };

    // In Online Mode, wait until all humans have submitted
    if (roomCode) {
      const updatedState = { ...gameState, pendingChoices: nextPending };
      // Fill bot choices if host
      const allHumansSubmitted = updatedState.players
        .filter((p) => !p.isBot)
        .every((p) => nextPending[p.id]);
      if (allHumansSubmitted) {
        updatedState.players
          .filter((p) => p.isBot)
          .forEach((bot) => {
            nextPending[bot.id] = chooseBotEverydayOption(bot, updatedState.trackers);
          });
        syncOnlineState(resolveAllChoices({ ...updatedState, pendingChoices: nextPending }));
      } else {
        syncOnlineState(updatedState);
      }
      setSelectedChoiceCard(null);
      setSelectedChoiceOption(null);
      return;
    }

    // In Local Mode, check if another human needs to pass-and-play
    const humanPlayers = gameState.players.filter((p) => !p.isBot);
    if (gameState.activePlayerIndex + 1 < humanPlayers.length) {
      setGameState({
        ...gameState,
        pendingChoices: nextPending,
        activePlayerIndex: gameState.activePlayerIndex + 1,
      });
      setPrivacyReady(false);
      setSelectedChoiceCard(null);
      setSelectedChoiceOption(null);
      return;
    }

    // All local humans done -> bots pick -> resolve choices!
    gameState.players
      .filter((p) => p.isBot)
      .forEach((bot) => {
        nextPending[bot.id] = chooseBotEverydayOption(bot, gameState.trackers);
      });

    const resolved = resolveAllChoices({ ...gameState, pendingChoices: nextPending });
    setGameState(resolved);
    setSelectedChoiceCard(null);
    setSelectedChoiceOption(null);
  };

  // Lock in Alternative Action for active human player
  const handleConfirmAction = () => {
    const activePlayer = getActiveHumanPlayer();
    const pick = selectedActionCard || 'PASS';
    if (pick !== 'PASS') soundEngine.playStewardshipChime();
    else soundEngine.playCardFlip();

    const nextPending = {
      ...gameState.pendingActions,
      [activePlayer.id]: pick,
    };

    if (roomCode) {
      const updatedState = { ...gameState, pendingActions: nextPending };
      const allHumansSubmitted = updatedState.players
        .filter((p) => !p.isBot)
        .every((p) => nextPending[p.id]);
      if (allHumansSubmitted) {
        updatedState.players
          .filter((p) => p.isBot)
          .forEach((bot) => {
            nextPending[bot.id] = chooseBotAlternativeAction(bot, updatedState.trackers);
          });
        const resolved = resolveAllActions({ ...updatedState, pendingActions: nextPending });
        if (resolved.newlyTriggeredButterflies.length > 0) soundEngine.playWarning();
        syncOnlineState(resolved);
      } else {
        syncOnlineState(updatedState);
      }
      setSelectedActionCard(null);
      return;
    }

    const humanPlayers = gameState.players.filter((p) => !p.isBot);
    if (gameState.activePlayerIndex + 1 < humanPlayers.length) {
      setGameState({
        ...gameState,
        pendingActions: nextPending,
        activePlayerIndex: gameState.activePlayerIndex + 1,
      });
      setPrivacyReady(false);
      setSelectedActionCard(null);
      return;
    }

    gameState.players
      .filter((p) => p.isBot)
      .forEach((bot) => {
        nextPending[bot.id] = chooseBotAlternativeAction(bot, gameState.trackers);
      });

    const resolved = resolveAllActions({ ...gameState, pendingActions: nextPending });
    if (resolved.newlyTriggeredButterflies.length > 0) soundEngine.playWarning();
    setGameState(resolved);
    setSelectedActionCard(null);
  };

  // --------------------------------------------------------------------------
  // SECTION 5: RENDER LOBBY SCREEN
  // --------------------------------------------------------------------------
  if (!gameState || gameState.phase === 'LOBBY') {
    return (
      <div className="app-shell">
        <header className="top-bar">
          <div className="brand-lockup">
            <BrandGlobeEmblem size={46} />
            <div>
              <div className="brand-title">THE CONVENIENCE TRAP</div>
              <div className="brand-tagline">EVERY CHOICE HAS A COST. WHO PAYS IT?</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" onClick={() => setShowRules(true)} className="btn-groovy btn-sm btn-cream">
              📖 Instruction Sheet
            </button>
            <button type="button" onClick={toggleMute} className="btn-groovy btn-sm btn-cream">
              {muted ? '🔇 Muted' : '🔊 Sound On'}
            </button>
          </div>
        </header>

        <main className="riso-panel" style={{ maxWidth: 820, margin: '24px auto', padding: 28 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 18 }}>
            <button
              type="button"
              onClick={() => setModeTab('LOCAL')}
              className={`btn-groovy btn-sm ${modeTab === 'LOCAL' ? '' : 'btn-cream'}`}
            >
              🪴 Local Table (Solo vs Bots / Pass & Play)
            </button>
            <button
              type="button"
              onClick={() => setModeTab('ONLINE')}
              className={`btn-groovy btn-sm ${modeTab === 'ONLINE' ? '' : 'btn-cream'}`}
            >
              📡 Multi-Device Online Room
            </button>
          </div>

          {modeTab === 'LOCAL' ? (
            <div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', lineHeight: 1.15 }}>
                Gather 2–5 Players Around the Table
              </h1>
              <p style={{ marginTop: 8, opacity: 0.85 }}>
                Play solo against smart AI campus bots, or add multiple human seats to pass the
                laptop around with a privacy curtain between turns.
              </p>

              <div style={{ display: 'grid', gap: 10, margin: '18px 0' }}>
                {localSeats.map((seat, idx) => (
                  <div
                    key={seat.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 14px',
                      borderRadius: 14,
                      border: '2px solid var(--charcoal-green)',
                      background: seat.isBot ? 'var(--moss-light)' : 'var(--ochre-light)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
                      <span className="riso-badge">#{idx + 1}</span>
                      <input
                        type="text"
                        value={seat.name}
                        onChange={(e) => {
                          const updated = [...localSeats];
                          updated[idx].name = e.target.value;
                          setLocalSeats(updated);
                        }}
                        style={{
                          padding: '6px 10px',
                          borderRadius: 8,
                          border: '1.5px solid var(--charcoal-green)',
                          background: 'var(--paper-card)',
                          fontWeight: 700,
                          width: '100%',
                          maxWidth: 260,
                        }}
                      />
                      <span className="riso-badge">{seat.isBot ? '🤖 AI Bot' : '🧑 Human'}</span>
                    </div>
                    {localSeats.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeLocalSeat(seat.id)}
                        className="btn-groovy btn-sm btn-cream"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    disabled={localSeats.length >= 5}
                    onClick={() => addLocalSeat(false)}
                    className="btn-groovy btn-sm btn-cream"
                  >
                    + Add Human Player
                  </button>
                  <button
                    type="button"
                    disabled={localSeats.length >= 5}
                    onClick={() => addLocalSeat(true)}
                    className="btn-groovy btn-sm btn-cream"
                  >
                    + Add AI Bot
                  </button>
                </div>

                <button type="button" onClick={startLocalGame} className="btn-groovy btn-moss">
                  Deal Cards & Start Round 1 →
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem' }}>
                  Play Across Separate Phones & Laptops
                </h2>
                <span
                  className="riso-badge"
                  style={{ background: wsConnected ? 'var(--moss-light)' : 'var(--burnt-orange-light)' }}
                >
                  {wsConnected ? '● Room Server Ready' : '○ Server Offline (Run npm start)'}
                </span>
              </div>

              {!roomCode ? (
                <div style={{ marginTop: 16, display: 'grid', gap: 14 }}>
                  <div>
                    <label style={{ fontWeight: 700, fontSize: '0.85rem' }}>Your Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Ananya"
                      value={onlineName}
                      onChange={(e) => setOnlineName(e.target.value)}
                      style={{
                        display: 'block',
                        width: '100%',
                        maxWidth: 320,
                        marginTop: 6,
                        padding: '9px 12px',
                        borderRadius: 10,
                        border: '2px solid var(--charcoal-green)',
                      }}
                    />
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center' }}>
                    <button
                      type="button"
                      disabled={!wsConnected}
                      onClick={createOnlineRoom}
                      className="btn-groovy btn-moss"
                    >
                      Create New Room Code
                    </button>

                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        type="text"
                        placeholder="ROOM CODE"
                        value={joinCodeInput}
                        onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                        style={{
                          padding: '9px 12px',
                          borderRadius: 10,
                          border: '2px solid var(--charcoal-green)',
                          fontFamily: 'var(--font-mono)',
                          width: 140,
                        }}
                      />
                      <button
                        type="button"
                        disabled={!wsConnected || !joinCodeInput}
                        onClick={joinOnlineRoom}
                        className="btn-groovy"
                      >
                        Join Room
                      </button>
                    </div>
                  </div>
                  {onlineError && (
                    <div style={{ color: 'var(--burnt-orange)', fontWeight: 700 }}>{onlineError}</div>
                  )}
                </div>
              ) : (
                <div style={{ marginTop: 16 }}>
                  <div className="stat-box" style={{ background: 'var(--ochre-light)' }}>
                    <div className="stat-label">SHARE THIS ROOM CODE WITH FRIENDS</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '2rem', fontWeight: 700 }}>
                      {roomCode}
                    </div>
                  </div>
                  <div style={{ margin: '14px 0' }}>
                    <strong>Players in Room ({gameState.players.length}/5):</strong>
                    <ul style={{ paddingLeft: 20, marginTop: 6 }}>
                      {gameState.players.map((p) => (
                        <li key={p.id}>
                          {p.name} {p.isBot ? '🤖' : ''}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    {gameState.players.length < 5 && (
                      <button
                        type="button"
                        onClick={() => {
                          const updated = {
                            ...gameState,
                            players: [
                              ...gameState.players,
                              {
                                id: `bot-${Date.now()}`,
                                name: `Bot ${gameState.players.length + 1}`,
                                isBot: true,
                              },
                            ],
                          };
                          syncOnlineState(updated);
                        }}
                        className="btn-groovy btn-sm btn-cream"
                      >
                        + Add AI Bot
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={gameState.players.length < 2}
                      onClick={() => {
                        soundEngine.playCardFlip();
                        syncOnlineState(createInitialGameState(gameState.players));
                      }}
                      className="btn-groovy btn-moss"
                    >
                      Start Game ({gameState.players.length} Players) →
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>

        {showRules && <RulesModal onClose={() => setShowRules(false)} />}
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // SECTION 6: RENDER ACTIVE GAME TABLE & END-OF-GAME REFLECTION
  // --------------------------------------------------------------------------
  const activePlayer = getActiveHumanPlayer();

  return (
    <div className="app-shell">
      {/* TOP BAR & 5-STEP ROUND TRACKER */}
      <header className="top-bar">
        <div className="brand-lockup">
          <BrandGlobeEmblem size={40} />
          <div>
            <div className="brand-title">THE CONVENIENCE TRAP</div>
            <div className="brand-tagline">
              ROUND {gameState.round} OF 4 {roomCode ? `· ROOM ${roomCode}` : ''}
            </div>
          </div>
        </div>

        {gameState.phase === 'PLAYING' && (
          <div className="stepper-strip">
            {STEP_LABELS.map((st, i) => {
              const currentIdx = STEP_LABELS.findIndex((s) => s.id === gameState.step);
              return (
                <span
                  key={st.id}
                  className={`step-pill ${i === currentIdx ? 'active' : i < currentIdx ? 'done' : ''}`}
                >
                  {st.label}
                </span>
              );
            })}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" onClick={() => setShowRules(true)} className="btn-groovy btn-sm btn-cream">
            📖 Rules
          </button>
          <button type="button" onClick={toggleMute} className="btn-groovy btn-sm btn-cream">
            {muted ? '🔇' : '🔊'}
          </button>
          <button
            type="button"
            onClick={() => {
              setGameState(null);
              setRoomCode('');
            }}
            className="btn-groovy btn-sm btn-cream"
          >
            Exit
          </button>
        </div>
      </header>

      {/* SHARED ENVIRONMENTAL TRACKERS (ALWAYS VISIBLE AT TOP) */}
      <TrackersBoard
        trackers={gameState.trackers}
        revealedButterflies={gameState.revealedButterflies}
      />

      {gameState.phase === 'GAME_OVER' ? (
        <ReflectionScreen
          gameState={gameState}
          onPlayAgain={() => {
            setGameState(null);
            setRoomCode('');
          }}
        />
      ) : (
        <div className="table-layout">
          {/* LEFT COLUMN: PLAYER SHEET + TABLE LOG */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <PlayerSheet
              player={activePlayer}
              allPlayers={gameState.players}
              currentRound={gameState.round}
            />

            <div className="riso-panel" style={{ padding: 14 }}>
              <div className="stat-label" style={{ marginBottom: 6 }}>
                TABLE ACTIVITY FEED
              </div>
              <div style={{ maxHeight: 170, overflowY: 'auto', fontSize: '0.77rem' }}>
                {gameState.log.map((entry, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '4px 0',
                      borderBottom: '1px dashed rgba(30,43,34,0.2)',
                    }}
                  >
                    {entry}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: ACTIVE PHASE WORKSPACE */}
          <main className="riso-panel">
            {/* PASS-AND-PLAY PRIVACY CURTAIN */}
            {needsPrivacyCurtain && (gameState.step === 'CHOICE' || gameState.step === 'ACTION') ? (
              <div style={{ textAlign: 'center', padding: '44px 20px' }}>
                <span className="riso-badge" style={{ background: 'var(--retro-pink)' }}>
                  PASS THE DEVICE
                </span>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', margin: '12px 0' }}>
                  Hand the screen to {activePlayer.name}
                </h2>
                <p style={{ maxWidth: 460, margin: '0 auto 20px' }}>
                  Keep your cards secret until everyone locks in their choice!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playCardFlip();
                    setPrivacyReady(true);
                  }}
                  className="btn-groovy btn-moss"
                >
                  I am {activePlayer.name} — Show My Hand
                </button>
              </div>
            ) : (
              <>
                {/* STEP 2: MAKE AN EVERYDAY CHOICE */}
                {gameState.step === 'CHOICE' && (
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 10,
                        marginBottom: 14,
                      }}
                    >
                      <div>
                        <span className="riso-badge">STEP 2 · {activePlayer.name}’S TURN</span>
                        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.55rem', marginTop: 4 }}>
                          Pick 1 Everyday Choice Card & Choose Option A or B
                        </h2>
                      </div>
                      <button
                        type="button"
                        disabled={!selectedChoiceCard || !selectedChoiceOption}
                        onClick={handleConfirmChoice}
                        className="btn-groovy btn-orange"
                      >
                        Lock In Choice ✓
                      </button>
                    </div>

                    {roomCode && gameState.pendingChoices[activePlayer.id] ? (
                      <div style={{ padding: 24, textAlign: 'center' }}>
                        <h3>✓ Choice locked in! Waiting for other players in room...</h3>
                      </div>
                    ) : (
                      <div className="hand-grid">
                        {activePlayer.choiceHand.map((card) => (
                          <EverydayChoiceCard
                            key={card.id}
                            card={card}
                            player={activePlayer}
                            selectedOption={
                              selectedChoiceCard === card.id ? selectedChoiceOption : null
                            }
                            onSelectOption={(cId, optKey) => {
                              soundEngine.playCardFlip();
                              setSelectedChoiceCard(cId);
                              setSelectedChoiceOption(optKey);
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* REVEAL ALL PLAYER CHOICES */}
                {gameState.step === 'CHOICE_REVEAL' && (
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 10,
                        marginBottom: 16,
                      }}
                    >
                      <div>
                        <span className="riso-badge" style={{ background: 'var(--ochre-light)' }}>
                          ROUND {gameState.round} CHOICES REVEALED
                        </span>
                        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.55rem', marginTop: 4 }}>
                          How Everyone’s Choices Shifted the Trackers
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playCardFlip();
                          const next = resolveEcosystemEvent(gameState);
                          roomCode ? syncOnlineState(next) : setGameState(next);
                        }}
                        className="btn-groovy btn-moss"
                      >
                        Step 3: Draw Ecosystem Event →
                      </button>
                    </div>

                    <div style={{ display: 'grid', gap: 10 }}>
                      {gameState.players.map((p) => {
                        const rec = p.roundRecord.find((r) => r.round === gameState.round);
                        return (
                          <div
                            key={p.id}
                            className="stat-box"
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: 8,
                            }}
                          >
                            <div>
                              <strong>
                                {p.name} {p.isBot ? '🤖' : ''}
                              </strong>{' '}
                              — <span>{rec?.cardTitle}</span>
                            </div>
                            <div className="pill-row" style={{ marginTop: 0 }}>
                              <span className="pill-chip comfort">
                                Option {rec?.optionKey}: {rec?.optionLabel}
                              </span>
                              <span className="pill-chip">
                                +{rec?.comfortGained} Comfort
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* STEP 3: ECOSYSTEM EVENT CARD */}
                {gameState.step === 'EVENT' && gameState.activeEvent && (
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 10,
                        marginBottom: 16,
                      }}
                    >
                      <div>
                        <span className="riso-badge" style={{ background: 'var(--muted-blue-light)' }}>
                          STEP 3 · SHARED ECOSYSTEM EVENT
                        </span>
                        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.55rem', marginTop: 4 }}>
                          Forces Beyond Individual Consumer Control
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playCardFlip();
                          setPrivacyReady(false);
                          const next = { ...gameState, step: 'ACTION', activePlayerIndex: 0 };
                          roomCode ? syncOnlineState(next) : setGameState(next);
                        }}
                        className="btn-groovy btn-moss"
                      >
                        Step 4: Alternative Actions →
                      </button>
                    </div>

                    <div style={{ maxWidth: 380 }}>
                      <EventOrButterflyCard card={gameState.activeEvent} type="event" />
                    </div>
                  </div>
                )}

                {/* STEP 4: TAKE AN ALTERNATIVE ACTION */}
                {gameState.step === 'ACTION' && (
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 10,
                        marginBottom: 14,
                      }}
                    >
                      <div>
                        <span className="riso-badge" style={{ background: 'var(--moss-light)' }}>
                          STEP 4 · {activePlayer.name}’S RESPONSE
                        </span>
                        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.55rem', marginTop: 4 }}>
                          Play 1 Alternative Action Card or Pass
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={handleConfirmAction}
                        className="btn-groovy btn-moss"
                      >
                        {selectedActionCard ? 'Play Selected Action (+1 Stewardship) ✓' : 'Pass Action Turn →'}
                      </button>
                    </div>

                    {roomCode && gameState.pendingActions[activePlayer.id] ? (
                      <div style={{ padding: 24, textAlign: 'center' }}>
                        <h3>✓ Action turn submitted! Waiting for other players...</h3>
                      </div>
                    ) : (
                      <div className="hand-grid" style={{ maxWidth: 620 }}>
                        {activePlayer.actionHand.map((card) => (
                          <AlternativeActionCard
                            key={card.id}
                            card={card}
                            player={activePlayer}
                            selected={selectedActionCard === card.id}
                            onSelect={(id) => {
                              soundEngine.playCardFlip();
                              setSelectedActionCard((prev) => (prev === id ? null : id));
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* STEP 5: BUTTERFLY EFFECT CHECK */}
                {gameState.step === 'BUTTERFLY' && (
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 10,
                        marginBottom: 16,
                      }}
                    >
                      <div>
                        <span className="riso-badge" style={{ background: 'var(--retro-pink)' }}>
                          STEP 5 · BUTTERFLY EFFECT CHECK
                        </span>
                        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.55rem', marginTop: 4 }}>
                          {gameState.newlyTriggeredButterflies.length > 0
                            ? '🦋 Ecological Ripple Effects Triggered!'
                            : 'No New Butterfly Thresholds Crossed This Round'}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playCardFlip();
                          setPrivacyReady(false);
                          const next = advanceRoundOrFinish(gameState);
                          roomCode ? syncOnlineState(next) : setGameState(next);
                        }}
                        className="btn-groovy btn-orange"
                      >
                        {gameState.round >= 4 ||
                        gameState.trackers.W >= 10 ||
                        gameState.trackers.E >= 10 ||
                        gameState.trackers.R >= 10
                          ? 'View Final Two Stories & Reflection →'
                          : `Start Round ${gameState.round + 1} →`}
                      </button>
                    </div>

                    {gameState.newlyTriggeredButterflies.length > 0 ? (
                      <div className="hand-grid">
                        {gameState.newlyTriggeredButterflies.map((bf) => (
                          <EventOrButterflyCard key={bf.id} card={bf} type="butterfly" />
                        ))}
                      </div>
                    ) : (
                      <div className="stat-box" style={{ background: 'var(--moss-light)', padding: 18 }}>
                        <strong>Systems Holding:</strong> Every tracker that hasn’t triggered yet
                        remains below 6. Keep coordinating your everyday choices and stewardship
                        actions!
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      )}

      {showRules && <RulesModal onClose={() => setShowRules(false)} />}
    </div>
  );
}