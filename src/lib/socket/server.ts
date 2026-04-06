import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import {
  ClientToServerEvents,
  ServerToClientEvents,
  Room,
  Player,
  GameState,
  RoomSettings,
  DEFAULT_ROOM_SETTINGS,
  Card,
  CardColor,
  GamePlayer,
} from '@/types';
import {
  createInitialGameState,
  transitionToStatus,
  getCurrentPlayer,
  getTopCard,
} from '@/lib/game-engine/state-machine';
import {
  canPlayCard,
  getPlayableCards,
  hasPlayableCard,
} from '@/lib/game-engine/validation';
import { playCard, drawCard, declareUno, challengeUno } from '@/lib/game-engine/turn';

interface RoomData {
  room: Room;
  players: Map<string, Player>;
  gameState: GameState | null;
  settings: RoomSettings;
}

interface ConnectedUser {
  socketId: string;
  playerId: string;
  roomCode: string;
}

const rooms = new Map<string, RoomData>();
const connectedUsers = new Map<string, ConnectedUser>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

function generatePlayerId(): string {
  return uuidv4();
}

const io = new Server<ClientToServerEvents, ServerToClientEvents>({
  cors: {
    origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
});

io.on('connection', (socket: Socket<ClientToServerEvents, ServerToClientEvents>) => {
  console.log(`Client connected: ${socket.id}`);

  socket.on('join_room', ({ roomCode, playerName, playerId }) => {
    const roomData = rooms.get(roomCode);
    
    if (!roomData) {
      socket.emit('error', { code: 'ROOM_NOT_FOUND', message: 'Room does not exist' });
      return;
    }
    
    let player = playerId ? roomData.players.get(playerId) : undefined;
    let actualPlayerId = playerId;
    
    if (!player && playerName) {
      if (roomData.players.size >= roomData.settings.maxPlayers) {
        socket.emit('error', { code: 'ROOM_FULL', message: 'Room is full' });
        return;
      }
      
      actualPlayerId = generatePlayerId();
      const colors = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f59e0b'];
      const usedColors = new Set(Array.from(roomData.players.values()).map((p: Player) => p.color));
      const availableColor = colors.find(c => !usedColors.has(c)) || colors[0];
      
      const newPlayer: Player = {
        id: actualPlayerId!,
        roomId: roomData.room.id,
        name: playerName,
        color: availableColor,
        isHost: false,
        isReady: false,
        isConnected: true,
        lastSeen: new Date().toISOString(),
      };
      
      roomData.players.set(actualPlayerId!, newPlayer);
      io.to(roomCode).emit('player_joined', { player: newPlayer });
      player = newPlayer;
    }
    
    if (!player) {
      socket.emit('error', { code: 'PLAYER_NOT_FOUND', message: 'Player not in this room' });
      return;
    }
    
    socket.join(roomCode);
    
    player.isConnected = true;
    player.lastSeen = new Date().toISOString();
    
    connectedUsers.set(socket.id, {
      socketId: socket.id,
      playerId: actualPlayerId || playerId || '',
      roomCode,
    });
    
    io.to(roomCode).emit('room_updated', {
      players: Array.from(roomData.players.values()),
      settings: roomData.settings,
    });
    
    socket.emit('room_joined', {
      room: roomData.room,
      players: Array.from(roomData.players.values()),
      settings: roomData.settings,
    });
    
    if (roomData.gameState) {
      socket.emit('game_started', {
        gameState: roomData.gameState,
      });
    }
    
    console.log(`Player ${player.name} joined room ${roomCode}`);
  });

  socket.on('leave_room', ({ roomCode, playerId }) => {
    handlePlayerLeave(socket, roomCode, playerId, 'left');
  });

  socket.on('start_game', ({ roomCode, playerId }) => {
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
    
    const playersReady = Array.from(roomData.players.values()).filter(p => p.isReady);
    if (playersReady.length !== roomData.players.size && roomData.players.size > 2) {
      socket.emit('error', { code: 'NOT_ALL_READY', message: 'All players must be ready' });
      return;
    }
    
    const gamePlayers: GamePlayer[] = Array.from(roomData.players.values()).map(p => ({
      ...p,
      hand: [],
      hasDeclaredUno: false,
      consecutiveTimeouts: 0,
    }));
    
    const gameState = createInitialGameState(roomData.room.id, gamePlayers, roomData.settings);
    roomData.gameState = gameState;
    roomData.room.status = 'playing';
    
    io.to(roomCode).emit('game_started', { gameState });
    
    console.log(`Game started in room ${roomCode}`);
  });

  socket.on('play_card', ({ roomCode, playerId, cardId, chosenColor }) => {
    const roomData = rooms.get(roomCode);
    
    if (!roomData || !roomData.gameState) {
      socket.emit('error', { code: 'GAME_NOT_STARTED', message: 'Game has not started' });
      return;
    }
    
    const gameState = roomData.gameState;
    const currentPlayer = getCurrentPlayer(gameState);
    
    if (currentPlayer.id !== playerId) {
      socket.emit('error', { code: 'NOT_YOUR_TURN', message: 'Not your turn' });
      return;
    }
    
    const card = currentPlayer.hand.find(c => c.id === cardId);
    if (!card) {
      socket.emit('error', { code: 'CARD_NOT_FOUND', message: 'Card not in hand' });
      return;
    }
    
    const topCard = getTopCard(gameState);
    
    if (gameState.effectStack.type) {
      if (card.value !== gameState.effectStack.type) {
        socket.emit('error', { code: 'MUST_STACK', message: 'Must stack or draw cards' });
        return;
      }
    } else {
      if (!canPlayCard(card, topCard, gameState.currentColor)) {
        socket.emit('error', { code: 'INVALID_CARD', message: 'Card cannot be played' });
        return;
      }
    }
    
    if (card.color === 'wild' && !chosenColor) {
      socket.emit('error', { code: 'COLOR_REQUIRED', message: 'Must choose a color for wild cards' });
      return;
    }
    
    try {
      const { newGameState, events } = playCard(gameState, playerId, cardId, chosenColor);
      roomData.gameState = newGameState;
      
      io.to(roomCode).emit('card_played', {
        playerId,
        card,
        gameState: newGameState,
      });
      
      io.to(roomCode).emit('state_updated', {
        gameState: newGameState,
        event: 'card_played',
      });
      
      if (newGameState.status === 'FINISHED') {
        io.to(roomCode).emit('game_over', {
          winnerId: newGameState.winner!,
          rankings: newGameState.players,
          finalState: newGameState,
        });
      }
    } catch (error) {
      socket.emit('error', {
        code: 'PLAY_FAILED',
        message: error instanceof Error ? error.message : 'Failed to play card',
      });
    }
  });

  socket.on('draw_card', ({ roomCode, playerId }) => {
    const roomData = rooms.get(roomCode);
    
    if (!roomData || !roomData.gameState) {
      socket.emit('error', { code: 'GAME_NOT_STARTED', message: 'Game has not started' });
      return;
    }
    
    const gameState = roomData.gameState;
    const currentPlayer = getCurrentPlayer(gameState);
    
    if (currentPlayer.id !== playerId) {
      socket.emit('error', { code: 'NOT_YOUR_TURN', message: 'Not your turn' });
      return;
    }
    
    const topCard = getTopCard(gameState);
    
    if (hasPlayableCard(currentPlayer.hand, topCard, gameState.currentColor) && !gameState.effectStack.type) {
      socket.emit('error', { code: 'CAN_PLAY', message: 'You have playable cards' });
      return;
    }
    
    try {
      const { newGameState, events } = drawCard(gameState, playerId);
      roomData.gameState = newGameState;
      
      io.to(roomCode).emit('cards_drawn', {
        playerId,
        count: 1,
        cards: [],
        gameState: newGameState,
      });
      
      io.to(roomCode).emit('state_updated', {
        gameState: newGameState,
        event: 'cards_drawn',
      });
    } catch (error) {
      socket.emit('error', {
        code: 'DRAW_FAILED',
        message: error instanceof Error ? error.message : 'Failed to draw card',
      });
    }
  });

  socket.on('declare_uno', ({ roomCode, playerId }) => {
    const roomData = rooms.get(roomCode);
    
    if (!roomData || !roomData.gameState) {
      socket.emit('error', { code: 'GAME_NOT_STARTED', message: 'Game has not started' });
      return;
    }
    
    const gameState = roomData.gameState;
    const player = gameState.players.find(p => p.id === playerId);
    
    if (!player) {
      socket.emit('error', { code: 'PLAYER_NOT_FOUND', message: 'Player not found' });
      return;
    }
    
    if (player.hand.length !== 2) {
      socket.emit('error', { code: 'NOT_TWO_CARDS', message: 'Must have exactly 2 cards to declare UNO' });
      return;
    }
    
    try {
      const newGameState = declareUno(gameState, playerId);
      roomData.gameState = newGameState;
      
      io.to(roomCode).emit('uno_called', { playerId });
    } catch (error) {
      socket.emit('error', {
        code: 'UNO_FAILED',
        message: error instanceof Error ? error.message : 'Failed to declare UNO',
      });
    }
  });

  socket.on('challenge_uno', ({ roomCode, challengerId, targetId }) => {
    const roomData = rooms.get(roomCode);
    
    if (!roomData || !roomData.gameState) {
      socket.emit('error', { code: 'GAME_NOT_STARTED', message: 'Game has not started' });
      return;
    }
    
    try {
      const { newGameState, success, cardsDrawn } = challengeUno(roomData.gameState, challengerId, targetId);
      roomData.gameState = newGameState;
      
      io.to(roomCode).emit('uno_challenged', {
        challengerId,
        targetId,
        success,
      });
      
      if (success) {
        io.to(roomCode).emit('uno_failed', {
          playerId: targetId,
          penalty: cardsDrawn,
        });
      }
      
      io.to(roomCode).emit('state_updated', {
        gameState: newGameState,
        event: 'uno_challenged',
      });
    } catch (error) {
      socket.emit('error', {
        code: 'CHALLENGE_FAILED',
        message: error instanceof Error ? error.message : 'Failed to challenge UNO',
      });
    }
  });

  socket.on('ready_up', ({ roomCode, playerId, isReady }) => {
    const roomData = rooms.get(roomCode);
    
    if (!roomData) {
      socket.emit('error', { code: 'ROOM_NOT_FOUND', message: 'Room not found' });
      return;
    }
    
    const player = roomData.players.get(playerId);
    if (!player) {
      socket.emit('error', { code: 'PLAYER_NOT_FOUND', message: 'Player not found' });
      return;
    }
    
    player.isReady = isReady;
    
    io.to(roomCode).emit('player_ready', { playerId, isReady });
  });

  socket.on('kick_player', ({ roomCode, hostId, targetId }) => {
    const roomData = rooms.get(roomCode);
    
    if (!roomData) {
      socket.emit('error', { code: 'ROOM_NOT_FOUND', message: 'Room not found' });
      return;
    }
    
    const host = roomData.players.get(hostId);
    if (!host?.isHost) {
      socket.emit('error', { code: 'NOT_HOST', message: 'Only the host can kick players' });
      return;
    }
    
    const targetSocketId = Array.from(connectedUsers.entries())
      .find(([, user]) => user.roomCode === roomCode && user.playerId === targetId)?.[0];
    
    if (targetSocketId) {
      const targetSocketObj = io.sockets.sockets.get(targetSocketId);
      if (targetSocketObj) {
        targetSocketObj.leave(roomCode);
        targetSocketObj.emit('error', { code: 'KICKED', message: 'You have been kicked from the room' });
        handlePlayerLeave(targetSocketObj, roomCode, targetId, 'kicked');
      }
      connectedUsers.delete(targetSocketId);
    }
  });

  socket.on('send_message', ({ roomCode, playerId, message }) => {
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

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
    
    const user = connectedUsers.get(socket.id);
    if (user) {
      handlePlayerLeave(socket, user.roomCode, user.playerId, 'disconnected');
      connectedUsers.delete(socket.id);
    }
  });
});

function handlePlayerLeave(
  socket: Socket<ClientToServerEvents, ServerToClientEvents>,
  roomCode: string,
  playerId: string,
  reason: string
) {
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
    console.log(`Room ${roomCode} deleted - no players remaining`);
  } else if (player.isHost) {
    const newHost = Array.from(roomData.players.values())[0];
    newHost.isHost = true;
    roomData.room.hostId = newHost.id;
    
    io.to(roomCode).emit('room_updated', {
      players: Array.from(roomData.players.values()),
      settings: roomData.settings,
    });
  }
  
  connectedUsers.delete(socket.id);
}

export function createRoom(
  hostName: string,
  settings: Partial<RoomSettings> = {}
): { roomCode: string; playerId: string; room: Room; settings: RoomSettings } {
  const roomCode = generateRoomCode();
  const playerId = generatePlayerId();
  
  const fullSettings: RoomSettings = {
    ...DEFAULT_ROOM_SETTINGS,
    ...settings,
  };
  
  const room: Room = {
    id: uuidv4(),
    code: roomCode,
    hostId: playerId,
    settings: fullSettings,
    status: 'waiting',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  const hostPlayer: Player = {
    id: playerId,
    roomId: room.id,
    name: hostName,
    color: '#ef4444',
    isHost: true,
    isReady: false,
    isConnected: true,
    lastSeen: new Date().toISOString(),
  };
  
  const roomData: RoomData = {
    room,
    players: new Map([[playerId, hostPlayer]]),
    gameState: null,
    settings: fullSettings,
  };
  
  rooms.set(roomCode, roomData);
  
  return { roomCode, playerId, room, settings: fullSettings };
}

export function joinRoom(
  roomCode: string,
  playerName: string
): { playerId: string; room: Room; players: Player[]; settings: RoomSettings } | null {
  const roomData = rooms.get(roomCode);
  
  if (!roomData) return null;
  
  if (roomData.players.size >= roomData.settings.maxPlayers) {
    return null;
  }
  
  const playerId = generatePlayerId();
  const colors = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f59e0b'];
  const usedColors = new Set(Array.from(roomData.players.values()).map(p => p.color));
  const availableColor = colors.find(c => !usedColors.has(c)) || colors[0];
  
  const player: Player = {
    id: playerId,
    roomId: roomData.room.id,
    name: playerName,
    color: availableColor,
    isHost: false,
    isReady: false,
    isConnected: true,
    lastSeen: new Date().toISOString(),
  };
  
  roomData.players.set(playerId, player);
  
  return {
    playerId,
    room: roomData.room,
    players: Array.from(roomData.players.values()),
    settings: roomData.settings,
  };
}

export function getRoom(roomCode: string): RoomData | undefined {
  return rooms.get(roomCode);
}

export { io };

export function attachSocketServer(httpServer: HttpServer): typeof io {
  io.attach(httpServer);
  return io;
}
