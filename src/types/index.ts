export type CardColor = 'red' | 'blue' | 'green' | 'yellow' | 'wild';
export type CardValue = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'skip' | 'reverse' | '+2' | '+4' | 'wild';
export type CardType = 'number' | 'action' | 'wild';

export interface Card {
  id: string;
  color: CardColor;
  value: CardValue;
  type: CardType;
}

export type GameStatus = 'WAITING' | 'STARTED' | 'IN_TURN' | 'RESOLVING_EFFECTS' | 'FINISHED';

export type RoomStatus = 'waiting' | 'starting' | 'playing' | 'finished';

export interface RoomSettings {
  maxPlayers: number;
  turnTimer: number | null;
  noMercyRules: boolean;
  sevenZeroRule: boolean;
}

export interface Room {
  id: string;
  code: string;
  hostId: string;
  settings: RoomSettings;
  status: RoomStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Player {
  id: string;
  roomId: string;
  name: string;
  color: string;
  isHost: boolean;
  isReady: boolean;
  isConnected: boolean;
  lastSeen: string;
}

export interface GamePlayer extends Player {
  hand: Card[];
  hasDeclaredUno: boolean;
  consecutiveTimeouts: number;
}

export interface EffectStack {
  type: '+2' | '+4' | null;
  count: number;
}

export interface UnoCall {
  playerId: string;
  timestamp: number;
}

export interface GameState {
  id: string;
  roomId: string;
  status: GameStatus;
  deck: Card[];
  discardPile: Card[];
  players: GamePlayer[];
  currentPlayerIndex: number;
  direction: 1 | -1;
  currentColor: CardColor;
  effectStack: EffectStack;
  unoCalls: UnoCall[];
  turnStartTime: number;
  turnDuration: number | null;
  winner: string | null;
  rankings: string[];
  createdAt: string;
  updatedAt: string;
}

export interface GameEvent {
  id: string;
  gameId: string;
  eventType: GameEventType;
  eventData: Record<string, unknown>;
  playerId: string | null;
  timestamp: string;
}

export type GameEventType = 
  | 'game_started'
  | 'card_played'
  | 'cards_drawn'
  | 'uno_called'
  | 'uno_failed'
  | 'uno_challenged'
  | 'player_skipped'
  | 'reverse_played'
  | 'effect_stacked'
  | 'turn_changed'
  | 'game_over';

export interface ClientToServerEvents {
  create_room: (data: { playerName: string; settings?: Partial<RoomSettings> }) => void;
  join_room: (data: { roomCode: string; playerName?: string; playerId?: string }) => void;
  leave_room: (data: { roomCode: string; playerId: string }) => void;
  start_game: (data: { roomCode: string; playerId: string }) => void;
  play_card: (data: { roomCode: string; playerId: string; cardId: string; chosenColor?: CardColor }) => void;
  draw_card: (data: { roomCode: string; playerId: string }) => void;
  declare_uno: (data: { roomCode: string; playerId: string }) => void;
  challenge_uno: (data: { roomCode: string; challengerId: string; targetId: string }) => void;
  ready_up: (data: { roomCode: string; playerId: string; isReady: boolean }) => void;
  kick_player: (data: { roomCode: string; hostId: string; targetId: string }) => void;
  send_message: (data: { roomCode: string; playerId: string; message: string }) => void;
}

export interface ServerToClientEvents {
  room_created: (data: { roomCode: string; playerId: string; room: Room; players: Player[]; settings: RoomSettings }) => void;
  room_joined: (data: { room: Room; players: Player[]; settings: RoomSettings; playerId?: string }) => void;
  room_updated: (data: { players: Player[]; settings: RoomSettings }) => void;
  player_joined: (data: { player: Player }) => void;
  player_left: (data: { playerId: string; reason: string }) => void;
  player_ready: (data: { playerId: string; isReady: boolean }) => void;
  game_started: (data: { gameState: GameState }) => void;
  state_updated: (data: { gameState: GameState; event: GameEventType }) => void;
  card_played: (data: { playerId: string; card: Card; gameState: GameState }) => void;
  cards_drawn: (data: { playerId: string; count: number; cards: Card[]; gameState: GameState }) => void;
  turn_changed: (data: { nextPlayerId: string; timeRemaining: number | null }) => void;
  uno_called: (data: { playerId: string }) => void;
  uno_challenged: (data: { challengerId: string; targetId: string; success: boolean }) => void;
  uno_failed: (data: { playerId: string; penalty: number }) => void;
  effect_stacked: (data: { effect: '+2' | '+4'; stackCount: number }) => void;
  reverse_chain: (data: { chainLength: number }) => void;
  player_skipped: (data: { skippedPlayerId: string }) => void;
  game_over: (data: { winnerId: string; rankings: GamePlayer[]; finalState: GameState }) => void;
  message_received: (data: { playerId: string; playerName: string; message: string; timestamp: string }) => void;
  error: (data: { code: string; message: string }) => void;
  connection_established: (data: { playerId: string }) => void;
}

export interface RoomState {
  room: Room | null;
  players: Player[];
  settings: RoomSettings;
  messages: ChatMessage[];
  isConnected: boolean;
  error: string | null;
}

export interface ChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  message: string;
  timestamp: string;
}

export interface GameUIState {
  selectedCardId: string | null;
  hoveredCardId: string | null;
  isDragging: boolean;
  showUnoButton: boolean;
  showChallengeModal: boolean;
  challengeTarget: string | null;
  pendingUnoCall: boolean;
  animatingCards: string[];
  toasts: Toast[];
}

export interface Toast {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
  duration?: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface CreateRoomRequest {
  playerName: string;
  settings?: Partial<RoomSettings>;
}

export interface CreateRoomResponse {
  roomCode: string;
  playerId: string;
  playerToken: string;
}

export interface JoinRoomRequest {
  roomCode: string;
  playerName: string;
}

export interface JoinRoomResponse {
  playerId: string;
  playerToken: string;
  room: Room;
  players: Player[];
  settings: RoomSettings;
}

export interface PlayCardRequest {
  roomCode: string;
  playerId: string;
  cardId: string;
  chosenColor?: CardColor;
}

export interface DrawCardRequest {
  roomCode: string;
  playerId: string;
}

export interface DeclareUnoRequest {
  roomCode: string;
  playerId: string;
}

export interface ChallengeUnoRequest {
  roomCode: string;
  challengerId: string;
  targetId: string;
}

export type Direction = 1 | -1;

export interface TurnInfo {
  playerId: string;
  playerIndex: number;
  timeRemaining: number | null;
  isMyTurn: boolean;
}

export interface PlayerPosition {
  playerId: string;
  position: 'top' | 'bottom' | 'left' | 'right';
  angle: number;
}

export const PLAYER_COLORS = [
  '#ef4444', // red
  '#3b82f6', // blue
  '#22c55e', // green
  '#eab308', // yellow
  '#a855f7', // purple
  '#f59e0b', // amber
] as const;

export const DEFAULT_ROOM_SETTINGS: RoomSettings = {
  maxPlayers: 6,
  turnTimer: null,
  noMercyRules: true,
  sevenZeroRule: true,
};
