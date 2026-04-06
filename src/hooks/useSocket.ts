'use client';

import { useEffect, useRef, useCallback, useState, useMemo } from 'react';
import { io, Socket } from 'socket.io-client';
import type { Room, Player, GameState, RoomSettings, CardColor, GamePlayer } from '@/types';

interface SocketCallbacks {
  onConnectionEstablished?: (playerId: string) => void;
  onRoomCreated?: (data: { roomCode: string; playerId: string; room: Room; players: Player[]; settings: RoomSettings }) => void;
  onRoomJoined?: (data: { room: Room; players: Player[]; settings: RoomSettings; playerId?: string }) => void;
  onRoomUpdated?: (data: { players: Player[]; settings: RoomSettings }) => void;
  onPlayerJoined?: (player: Player) => void;
  onPlayerLeft?: (data: { playerId: string; reason: string }) => void;
  onPlayerReady?: (data: { playerId: string; isReady: boolean }) => void;
  onGameStarted?: (data: { gameState: GameState }) => void;
  onStateUpdated?: (data: { gameState: GameState; event: string }) => void;
  onCardPlayed?: (data: { playerId: string; card: any; gameState: GameState }) => void;
  onCardsDrawn?: (data: { playerId: string; count: number; cards: any[]; gameState: GameState }) => void;
  onTurnChanged?: (data: { nextPlayerId: string; timeRemaining: number | null }) => void;
  onUnoCalled?: (data: { playerId: string }) => void;
  onUnoChallenged?: (data: { challengerId: string; targetId: string; success: boolean }) => void;
  onUnoFailed?: (data: { playerId: string; penalty: number }) => void;
  onEffectStacked?: (data: { effect: '+2' | '+4'; stackCount: number }) => void;
  onGameOver?: (data: { winnerId: string; rankings: GamePlayer[]; finalState: GameState }) => void;
  onMessageReceived?: (data: { playerId: string; playerName: string; message: string; timestamp: string }) => void;
  onError?: (data: { code: string; message: string }) => void;
}

interface UseSocketOptions extends SocketCallbacks {
  playerId?: string;
  roomCode?: string;
}

interface SocketActions {
  createRoom: (playerName: string, settings?: Partial<RoomSettings>) => void;
  joinRoom: (roomCode: string, playerName?: string, playerId?: string) => void;
  leaveRoom: (roomCode: string, playerId: string) => void;
  startGame: (roomCode: string, playerId: string) => void;
  playCard: (roomCode: string, playerId: string, cardId: string, chosenColor?: CardColor) => void;
  drawCard: (roomCode: string, playerId: string) => void;
  declareUno: (roomCode: string, playerId: string) => void;
  challengeUno: (roomCode: string, challengerId: string, targetId: string) => void;
  readyUp: (roomCode: string, playerId: string, isReady: boolean) => void;
  kickPlayer: (roomCode: string, hostId: string, targetId: string) => void;
  sendMessage: (roomCode: string, playerId: string, message: string) => void;
}

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001';

interface GlobalSocket {
  socket: Socket | null;
  callbacks: SocketCallbacks;
  refCount: number;
  playerId?: string;
  roomCode?: string;
}

const globalSocket: GlobalSocket = {
  socket: null,
  callbacks: {},
  refCount: 0,
};

function createSocket(): Socket {
  if (globalSocket.socket && globalSocket.socket.connected) {
    return globalSocket.socket;
  }

  console.log('[useSocket] Creating new socket connection to:', SOCKET_URL);
  
  const socket = io(SOCKET_URL, {
    transports: ['polling', 'websocket'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 20000,
  });

  socket.on('connect', () => {
    console.log('[useSocket] Connected:', socket.id);
    globalSocket.callbacks.onRoomJoined?.({
      room: globalSocket.roomCode ? { id: '', code: globalSocket.roomCode, hostId: '', settings: {} as RoomSettings, status: 'waiting', createdAt: '', updatedAt: '' } : {} as Room,
      players: [],
      settings: {} as RoomSettings,
      playerId: globalSocket.playerId,
    });
  });

  socket.on('disconnect', (reason) => {
    console.log('[useSocket] Disconnected:', reason);
    if (reason === 'io server disconnect') {
      socket.connect();
    }
  });

  socket.on('connect_error', (error) => {
    console.error('[useSocket] Connection error:', error.message);
  });

  socket.on('room_created', (data) => globalSocket.callbacks.onRoomCreated?.(data));
  socket.on('room_joined', (data) => globalSocket.callbacks.onRoomJoined?.(data));
  socket.on('room_updated', (data) => globalSocket.callbacks.onRoomUpdated?.(data));
  socket.on('player_joined', (data) => globalSocket.callbacks.onPlayerJoined?.(data.player));
  socket.on('player_left', (data) => globalSocket.callbacks.onPlayerLeft?.(data));
  socket.on('player_ready', (data) => globalSocket.callbacks.onPlayerReady?.(data));
  socket.on('game_started', (data) => globalSocket.callbacks.onGameStarted?.(data));
  socket.on('state_updated', (data) => globalSocket.callbacks.onStateUpdated?.(data));
  socket.on('card_played', (data) => globalSocket.callbacks.onCardPlayed?.(data));
  socket.on('cards_drawn', (data) => globalSocket.callbacks.onCardsDrawn?.(data));
  socket.on('turn_changed', (data) => globalSocket.callbacks.onTurnChanged?.(data));
  socket.on('uno_called', (data) => globalSocket.callbacks.onUnoCalled?.(data));
  socket.on('uno_challenged', (data) => globalSocket.callbacks.onUnoChallenged?.(data));
  socket.on('uno_failed', (data) => globalSocket.callbacks.onUnoFailed?.(data));
  socket.on('effect_stacked', (data) => globalSocket.callbacks.onEffectStacked?.(data));
  socket.on('game_over', (data) => globalSocket.callbacks.onGameOver?.(data));
  socket.on('message_received', (data) => globalSocket.callbacks.onMessageReceived?.(data));
  socket.on('error', (data) => globalSocket.callbacks.onError?.(data));

  globalSocket.socket = socket;
  return socket;
}

export function useSocket(options: UseSocketOptions = {}): SocketActions & { isConnected: boolean; connectionError: string | null } {
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  
  const callbacksRef = useRef<SocketCallbacks>(options);
  const isInitializedRef = useRef(false);

  callbacksRef.current = options;

  useEffect(() => {
    if (isInitializedRef.current) return;
    isInitializedRef.current = true;

    globalSocket.refCount++;
    globalSocket.playerId = options.playerId;
    globalSocket.roomCode = options.roomCode;
    globalSocket.callbacks = callbacksRef.current;

    const socket = createSocket();

    const handleConnect = () => {
      setIsConnected(true);
      setConnectionError(null);
      
      if (options.playerId && options.roomCode) {
        socket.emit('join_room', { roomCode: options.roomCode, playerId: options.playerId });
      }
    };

    const handleDisconnect = (reason: string) => {
      console.log('[useSocket] Disconnected:', reason);
      setIsConnected(false);

      if (reason === 'io server disconnect') {
        socket.connect();
      }
    };

    const handleConnectError = (error: Error) => {
      console.error('[useSocket] Connection error:', error.message);
      setConnectionError('Failed to connect to server');
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);

    if (socket.connected) {
      setIsConnected(true);
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      
      globalSocket.refCount--;
      globalSocket.callbacks = {};
    };
  }, []);

  const actions = useMemo<SocketActions>(() => ({
    createRoom: (playerName: string, settings?: Partial<RoomSettings>) => {
      globalSocket.socket?.emit('create_room', { playerName, settings });
    },

    joinRoom: (roomCode: string, playerName?: string, playerId?: string) => {
      globalSocket.playerId = playerId;
      globalSocket.roomCode = roomCode;
      globalSocket.socket?.emit('join_room', { roomCode, playerName, playerId });
    },

    leaveRoom: (roomCode: string, playerId: string) => {
      globalSocket.socket?.emit('leave_room', { roomCode, playerId });
    },

    startGame: (roomCode: string, playerId: string) => {
      globalSocket.socket?.emit('start_game', { roomCode, playerId });
    },

    playCard: (roomCode: string, playerId: string, cardId: string, chosenColor?: CardColor) => {
      globalSocket.socket?.emit('play_card', { roomCode, playerId, cardId, chosenColor });
    },

    drawCard: (roomCode: string, playerId: string) => {
      globalSocket.socket?.emit('draw_card', { roomCode, playerId });
    },

    declareUno: (roomCode: string, playerId: string) => {
      globalSocket.socket?.emit('declare_uno', { roomCode, playerId });
    },

    challengeUno: (roomCode: string, challengerId: string, targetId: string) => {
      globalSocket.socket?.emit('challenge_uno', { roomCode, challengerId, targetId });
    },

    readyUp: (roomCode: string, playerId: string, isReady: boolean) => {
      globalSocket.socket?.emit('ready_up', { roomCode, playerId, isReady });
    },

    kickPlayer: (roomCode: string, hostId: string, targetId: string) => {
      globalSocket.socket?.emit('kick_player', { roomCode, hostId, targetId });
    },

    sendMessage: (roomCode: string, playerId: string, message: string) => {
      globalSocket.socket?.emit('send_message', { roomCode, playerId, message });
    },
  }), []);

  return {
    ...actions,
    isConnected,
    connectionError,
  };
}

export function getSocket() {
  return globalSocket.socket;
}
