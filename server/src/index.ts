import { createServer } from 'http';
import { Server } from 'socket.io';

const PORT = process.env.SOCKET_PORT || 3001;

interface Player {
  id: string;
  name: string;
  color: string;
  isHost: boolean;
  isReady: boolean;
  isConnected: boolean;
  lastSeen: string;
}

interface RoomData {
  room: {
    id: string;
    code: string;
    hostId: string;
    settings: RoomSettings;
    status: 'waiting' | 'playing' | 'finished';
    createdAt: string;
    updatedAt: string;
  };
  players: Map<string, Player>;
  settings: RoomSettings;
}

interface RoomSettings {
  maxPlayers: number;
  turnTimer: number | null;
  noMercyRules: boolean;
  sevenZeroRule: boolean;
}

const rooms = new Map<string, RoomData>();
const socketToRoom = new Map<string, { roomCode: string; playerId: string }>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

function generatePlayerId(): string {
  return Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
}

const httpServer = createServer();

const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  transports: ['polling', 'websocket'],
  pingTimeout: 10000,
  pingInterval: 5000,
  connectTimeout: 10000,
  allowUpgrades: true,
});

console.log(`[Socket.io] Server starting on port ${PORT}...`);
console.log(`[Socket.io] CORS: origin: *`);

io.on('connection', (socket) => {
  console.log(`[Socket.io] Client connected: ${socket.id}, transport: ${socket.conn.transport.name}`);

  socket.conn.on('upgrade', (transport) => {
    console.log(`[Socket.io] Transport upgraded: ${transport.name}`);
  });

  socket.on('create_room', ({ playerName, settings }: { playerName: string; settings?: Partial<RoomSettings> }) => {
    const roomCode = generateRoomCode();
    const playerId = generatePlayerId();
    
    const room: RoomData['room'] = {
      id: generatePlayerId(),
      code: roomCode,
      hostId: playerId,
      settings: {
        maxPlayers: settings?.maxPlayers || 6,
        turnTimer: settings?.turnTimer ?? null,
        noMercyRules: settings?.noMercyRules ?? true,
        sevenZeroRule: settings?.sevenZeroRule ?? true,
      },
      status: 'waiting',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    const player: Player = {
      id: playerId,
      name: playerName,
      color: '#ef4444',
      isHost: true,
      isReady: false,
      isConnected: true,
      lastSeen: new Date().toISOString(),
    };
    
    const roomData: RoomData = {
      room,
      players: new Map([[playerId, player]]),
      settings: room.settings,
    };
    
    rooms.set(roomCode, roomData);
    socketToRoom.set(socket.id, { roomCode, playerId });
    socket.join(roomCode);
    
    socket.emit('room_created', {
      roomCode,
      playerId,
      room: roomData.room,
      players: Array.from(roomData.players.values()),
      settings: roomData.settings,
    });
    
    console.log(`[Socket.io] Room ${roomCode} created by ${playerName}`);
  });

  socket.on('join_room', ({ roomCode, playerName, playerId }: { roomCode: string; playerName?: string; playerId?: string }) => {
    roomCode = roomCode.toUpperCase();
    console.log(`[Socket.io] ${socket.id} joining room: ${roomCode}`);
    
    const roomData = rooms.get(roomCode);
    
    if (!roomData) {
      socket.emit('error', { code: 'ROOM_NOT_FOUND', message: 'Room does not exist' });
      return;
    }
    
    let player: Player | undefined;
    let actualPlayerId = playerId;
    
    if (playerId) {
      player = roomData.players.get(playerId);
      if (player) {
        player.isConnected = true;
        player.lastSeen = new Date().toISOString();
      }
    }
    
    if (!player && playerName) {
      if (roomData.players.size >= roomData.settings.maxPlayers) {
        socket.emit('error', { code: 'ROOM_FULL', message: 'Room is full' });
        return;
      }
      
      actualPlayerId = generatePlayerId();
      const colors = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f59e0b'];
      const usedColors = new Set(Array.from(roomData.players.values()).map((p: Player) => p.color));
      const availableColor = colors.find(c => !usedColors.has(c)) || colors[0];
      
      player = {
        id: actualPlayerId,
        name: playerName,
        color: availableColor,
        isHost: false,
        isReady: false,
        isConnected: true,
        lastSeen: new Date().toISOString(),
      };
      
      roomData.players.set(actualPlayerId, player);
      
      socket.to(roomCode).emit('player_joined', { player });
    }
    
    if (!player) {
      socket.emit('error', { code: 'PLAYER_NOT_FOUND', message: 'Could not join room' });
      return;
    }
    
    socketToRoom.set(socket.id, { roomCode, playerId: actualPlayerId! });
    socket.join(roomCode);
    
    io.to(roomCode).emit('room_updated', {
      players: Array.from(roomData.players.values()),
      settings: roomData.settings,
    });
    
    socket.emit('room_joined', {
      room: roomData.room,
      players: Array.from(roomData.players.values()),
      playerId: actualPlayerId,
      settings: roomData.settings,
    });
    
    console.log(`[Socket.io] Player ${player.name} joined room ${roomCode}`);
  });

  socket.on('leave_room', ({ roomCode, playerId }: { roomCode: string; playerId: string }) => {
    handlePlayerLeave(socket, roomCode, playerId, 'left');
  });

  socket.on('start_game', ({ roomCode, playerId }: { roomCode: string; playerId: string }) => {
    console.log(`[Socket.io] Start game request: ${roomCode}`);
    
    const roomData = rooms.get(roomCode);
    
    if (!roomData) {
      socket.emit('error', { code: 'ROOM_NOT_FOUND', message: 'Room not found' });
      return;
    }
    
    const player = roomData.players.get(playerId);
    
    if (!player?.isHost) {
      socket.emit('error', { code: 'NOT_HOST', message: 'Only the host can start the game' });
      return;
    }
    
    if (roomData.players.size < 2) {
      socket.emit('error', { code: 'NOT_ENOUGH_PLAYERS', message: 'Need at least 2 players to start' });
      return;
    }
    
    roomData.room.status = 'playing';
    
    const gameState = {
      id: generatePlayerId(),
      roomId: roomData.room.id,
      status: 'STARTED',
      deck: [],
      discardPile: [],
      players: Array.from(roomData.players.values()).map(p => ({ ...p, hand: [], hasDeclaredUno: false, consecutiveTimeouts: 0 })),
      currentPlayerIndex: 0,
      direction: 1 as const,
      currentColor: 'red',
      effectStack: { type: null, count: 0 },
      unoCalls: [],
      turnStartTime: Date.now(),
      turnDuration: roomData.settings.turnTimer,
      winner: null,
      rankings: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    io.to(roomCode).emit('game_started', { gameState });
    console.log(`[Socket.io] Game started in room ${roomCode}`);
  });

  socket.on('play_card', ({ roomCode, playerId, cardId, chosenColor }: { 
    roomCode: string; 
    playerId: string; 
    cardId: string; 
    chosenColor?: string;
  }) => {
    socket.to(roomCode).emit('state_updated', {
      gameState: null,
      event: 'card_played',
    });
  });

  socket.on('draw_card', ({ roomCode, playerId }: { roomCode: string; playerId: string }) => {
    console.log(`[Socket.io] Draw card: ${playerId}`);
  });

  socket.on('declare_uno', ({ roomCode, playerId }: { roomCode: string; playerId: string }) => {
    console.log(`[Socket.io] UNO declared: ${playerId}`);
    io.to(roomCode).emit('uno_called', { playerId });
  });

  socket.on('ready_up', ({ roomCode, playerId, isReady }: { roomCode: string; playerId: string; isReady: boolean }) => {
    const roomData = rooms.get(roomCode);
    if (!roomData) return;
    
    const player = roomData.players.get(playerId);
    if (!player) return;
    
    player.isReady = isReady;
    io.to(roomCode).emit('player_ready', { playerId, isReady });
  });

  socket.on('kick_player', ({ roomCode, hostId, targetId }: { roomCode: string; hostId: string; targetId: string }) => {
    const roomData = rooms.get(roomCode);
    if (!roomData) return;
    
    const host = roomData.players.get(hostId);
    if (!host?.isHost) {
      socket.emit('error', { code: 'NOT_HOST', message: 'Only the host can kick players' });
      return;
    }
    
    roomData.players.delete(targetId);
    
    io.to(roomCode).emit('room_updated', {
      players: Array.from(roomData.players.values()),
      settings: roomData.settings,
    });
    
    io.to(roomCode).emit('player_left', { playerId: targetId, reason: 'kicked' });
  });

  socket.on('send_message', ({ roomCode, playerId, message }: { 
    roomCode: string; 
    playerId: string; 
    message: string;
  }) => {
    const roomData = rooms.get(roomCode);
    if (!roomData) return;
    
    const player = roomData.players.get(playerId);
    if (!player) return;
    
    io.to(roomCode).emit('message_received', {
      playerId,
      playerName: player.name,
      message,
      timestamp: new Date().toISOString(),
    });
  });

  socket.on('disconnect', (reason) => {
    console.log(`[Socket.io] Client disconnected: ${socket.id}, reason: ${reason}`);
    
    const roomInfo = socketToRoom.get(socket.id);
    if (roomInfo) {
      handlePlayerLeave(socket, roomInfo.roomCode, roomInfo.playerId, 'disconnected');
      socketToRoom.delete(socket.id);
    }
  });

  socket.on('error', (error) => {
    console.error(`[Socket.io] Socket error: ${socket.id}`, error);
  });
});

function handlePlayerLeave(socket: any, roomCode: string, playerId: string, reason: string) {
  const roomData = rooms.get(roomCode);
  if (!roomData) return;
  
  const player = roomData.players.get(playerId);
  if (!player) return;
  
  player.isConnected = false;
  player.isReady = false;
  player.lastSeen = new Date().toISOString();
  
  socket.leave(roomCode);
  
  io.to(roomCode).emit('player_left', { playerId, reason });
  io.to(roomCode).emit('room_updated', {
    players: Array.from(roomData.players.values()),
    settings: roomData.settings,
  });
  
  if (roomData.players.size === 0) {
    rooms.delete(roomCode);
    console.log(`[Socket.io] Room ${roomCode} deleted - no players`);
  } else if (player.isHost) {
    const newHost = Array.from(roomData.players.values())[0];
    newHost.isHost = true;
    roomData.room.hostId = newHost.id;
    
    io.to(roomCode).emit('room_updated', {
      players: Array.from(roomData.players.values()),
      settings: roomData.settings,
    });
  }
}

httpServer.on('request', (req: any, res: any) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      timestamp: new Date().toISOString(),
      connections: io.engine.clientsCount,
      rooms: rooms.size,
    }));
  }
});

process.on('SIGTERM', () => {
  console.log('[Socket.io] SIGTERM received, closing gracefully...');
  io.close();
  httpServer.close();
  process.exit(0);
});

httpServer.listen(PORT, () => {
  console.log(`[Socket.io] Server running on http://localhost:${PORT}`);
  console.log(`[Socket.io] Health check: http://localhost:${PORT}/health`);
  console.log(`[Socket.io] Ready for connections`);
});

export { io, rooms };
