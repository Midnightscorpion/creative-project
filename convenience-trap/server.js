/* ============================================================================
   MULTI-DEVICE ONLINE ROOM SERVER (Option B)
   Lightweight WebSocket server allowing 2–5 players on phones/laptops
   to join a shared game room via a 4-letter code.
   ============================================================================ */
import { WebSocketServer } from 'ws';

const PORT = 8080;
const wss = new WebSocketServer({ port: PORT });

// In-memory store of active game rooms: { [roomCode]: { clients: Set<WebSocket>, state: Object } }
const rooms = new Map();

function generateRoomCode() {
  const words = ['LEAF', 'MOSS', 'FERN', 'SEED', 'ROOT', 'SOIL', 'RAIN', 'TREE', 'REED', 'STEM'];
  const base = words[Math.floor(Math.random() * words.length)];
  const suffix = Math.floor(10 + Math.random() * 89);
  return `${base}${suffix}`; // e.g. LEAF42
}

function broadcastToRoom(roomCode, payload) {
  const room = rooms.get(roomCode);
  if (!room) return;
  const message = JSON.stringify(payload);
  for (const client of room.clients) {
    if (client.readyState === 1) {
      client.send(message);
    }
  }
}

wss.on('connection', (ws) => {
  let currentRoom = null;

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString());

      // 1. Host creates a new room
      if (msg.type === 'CREATE_ROOM') {
        const code = generateRoomCode();
        rooms.set(code, { clients: new Set([ws]), state: msg.initialState });
        currentRoom = code;
        ws.send(JSON.stringify({ type: 'ROOM_CREATED', roomCode: code, state: msg.initialState }));
      }

      // 2. Player joins an existing room
      if (msg.type === 'JOIN_ROOM') {
        const code = (msg.roomCode || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          ws.send(JSON.stringify({ type: 'ERROR', message: `Room "${code}" not found.` }));
          return;
        }
        if (room.state?.phase !== 'LOBBY') {
          ws.send(JSON.stringify({ type: 'ERROR', message: 'Game already in progress!' }));
          return;
        }
        if (room.state.players.length >= 5) {
          ws.send(JSON.stringify({ type: 'ERROR', message: 'Room is full (max 5 players).' }));
          return;
        }
        room.clients.add(ws);
        currentRoom = code;
        ws.send(JSON.stringify({ type: 'ROOM_JOINED', roomCode: code, state: room.state }));
      }

      // 3. Synchronize authoritative game state across all connected devices
      if (msg.type === 'SYNC_STATE' && msg.roomCode) {
        const room = rooms.get(msg.roomCode);
        if (room) {
          room.state = msg.state;
          broadcastToRoom(msg.roomCode, { type: 'STATE_UPDATED', state: msg.state });
        }
      }
    } catch (err) {
      console.error('WebSocket message error:', err);
    }
  });

  ws.on('close', () => {
    if (currentRoom && rooms.has(currentRoom)) {
      const room = rooms.get(currentRoom);
      room.clients.delete(ws);
      if (room.clients.size === 0) {
        rooms.delete(currentRoom);
      }
    }
  });
});

console.log(`🪴 Multi-device Room Server listening on ws://localhost:${PORT}`);