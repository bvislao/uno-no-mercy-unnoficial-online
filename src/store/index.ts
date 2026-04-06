import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  Room,
  Player,
  GameState,
  RoomSettings,
  DEFAULT_ROOM_SETTINGS,
  ChatMessage,
  CardColor,
} from '@/types';

interface RoomState {
  room: Room | null;
  players: Player[];
  settings: RoomSettings;
  messages: ChatMessage[];
  myPlayerId: string | null;
  myPlayer: Player | null;
  isHost: boolean;
  isConnected: boolean;
  error: string | null;
  
  setRoom: (room: Room | null) => void;
  setPlayers: (players: Player[]) => void;
  updatePlayer: (playerId: string, updates: Partial<Player>) => void;
  addPlayer: (player: Player) => void;
  removePlayer: (playerId: string) => void;
  setSettings: (settings: RoomSettings) => void;
  addMessage: (message: ChatMessage) => void;
  setMyPlayerId: (playerId: string | null) => void;
  setIsConnected: (connected: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

const initialState = {
  room: null,
  players: [],
  settings: DEFAULT_ROOM_SETTINGS,
  messages: [],
  myPlayerId: null,
  myPlayer: null,
  isHost: false,
  isConnected: false,
  error: null,
};

export const useRoomStore = create<RoomState>()(
  persist(
    (set, get) => ({
      ...initialState,
      
      setRoom: (room) => {
        const myPlayerId = get().myPlayerId;
        const isHost = room ? room.hostId === myPlayerId : false;
        set({ room, isHost });
      },
      
      setPlayers: (players) => {
        const myPlayerId = get().myPlayerId;
        const myPlayer = players.find((p) => p.id === myPlayerId) || null;
        set({ players, myPlayer });
      },
      
      updatePlayer: (playerId, updates) => {
        set((state) => ({
          players: state.players.map((p) =>
            p.id === playerId ? { ...p, ...updates } : p
          ),
          myPlayer:
            state.myPlayer?.id === playerId
              ? { ...state.myPlayer, ...updates }
              : state.myPlayer,
        }));
      },
      
      addPlayer: (player) => {
        set((state) => ({
          players: [...state.players, player],
        }));
      },
      
      removePlayer: (playerId) => {
        set((state) => ({
          players: state.players.filter((p) => p.id !== playerId),
          myPlayer:
            state.myPlayer?.id === playerId ? null : state.myPlayer,
        }));
      },
      
      setSettings: (settings) => set({ settings }),
      
      addMessage: (message) => {
        set((state) => ({
          messages: [...state.messages, message].slice(-100),
        }));
      },
      
      setMyPlayerId: (playerId) => {
        const state = get();
        const isHost = state.room ? state.room.hostId === playerId : false;
        const myPlayer = playerId ? state.players.find((p) => p.id === playerId) || null : null;
        set({ myPlayerId: playerId, isHost, myPlayer });
      },
      
      setIsConnected: (connected) => set({ isConnected: connected }),
      
      setError: (error) => set({ error }),
      
      reset: () => set(initialState),
    }),
    {
      name: 'uno-room-storage',
      partialize: (state) => ({
        myPlayerId: state.myPlayerId,
      }),
    }
  )
);

interface GameStoreState {
  gameState: GameState | null;
  isGameStarted: boolean;
  lastUpdateTimestamp: number;
  
  setGameState: (gameState: GameState | null) => void;
  updateGameState: (gameState: GameState) => void;
  reconcileWithServer: (serverGameState: GameState) => boolean;
  reset: () => void;
}

export const useGameStore = create<GameStoreState>()((set, get) => ({
  gameState: null,
  isGameStarted: false,
  lastUpdateTimestamp: 0,
  
  setGameState: (gameState) => {
    if (gameState) {
      set({
        gameState,
        isGameStarted: true,
        lastUpdateTimestamp: Date.now(),
      });
    } else {
      set({
        gameState: null,
        isGameStarted: false,
        lastUpdateTimestamp: 0,
      });
    }
  },
  
  updateGameState: (gameState) => {
    set({
      gameState,
      lastUpdateTimestamp: Date.now(),
    });
  },
  
  reconcileWithServer: (serverGameState) => {
    const { gameState, lastUpdateTimestamp } = get();
    
    if (!gameState) {
      set({
        gameState: serverGameState,
        isGameStarted: true,
        lastUpdateTimestamp: Date.now(),
      });
      return true;
    }
    
    if (serverGameState.updatedAt !== gameState.updatedAt) {
      if (serverGameState.updatedAt > gameState.updatedAt) {
        set({
          gameState: serverGameState,
          lastUpdateTimestamp: Date.now(),
        });
        return true;
      }
    }
    
    return false;
  },
  
  reset: () => {
    set({
      gameState: null,
      isGameStarted: false,
      lastUpdateTimestamp: 0,
    });
  },
}));

interface UIState {
  selectedCardId: string | null;
  hoveredCardId: string | null;
  isDragging: boolean;
  showUnoButton: boolean;
  showColorPicker: boolean;
  showChallengeModal: boolean;
  challengeTarget: string | null;
  pendingUnoCall: boolean;
  animatingCards: string[];
  toasts: Toast[];
  showStartGameAnimation: boolean;
  
  setSelectedCard: (cardId: string | null) => void;
  setHoveredCard: (cardId: string | null) => void;
  setIsDragging: (dragging: boolean) => void;
  setShowUnoButton: (show: boolean) => void;
  setShowColorPicker: (show: boolean) => void;
  setShowChallengeModal: (show: boolean, targetId?: string | null) => void;
  setPendingUnoCall: (pending: boolean) => void;
  addAnimatingCard: (cardId: string) => void;
  removeAnimatingCard: (cardId: string) => void;
  clearAnimatingCards: () => void;
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
  setShowStartGameAnimation: (show: boolean) => void;
  reset: () => void;
}

interface Toast {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
  duration?: number;
}

export const useUIStore = create<UIState>()((set, get) => ({
  selectedCardId: null,
  hoveredCardId: null,
  isDragging: false,
  showUnoButton: false,
  showColorPicker: false,
  showChallengeModal: false,
  challengeTarget: null,
  pendingUnoCall: false,
  animatingCards: [],
  toasts: [],
  showStartGameAnimation: false,
  
  setSelectedCard: (cardId) => set({ selectedCardId: cardId }),
  setHoveredCard: (cardId) => set({ hoveredCardId: cardId }),
  setIsDragging: (dragging) => set({ isDragging: dragging }),
  setShowUnoButton: (show) => set({ showUnoButton: show }),
  setShowColorPicker: (show) => set({ showColorPicker: show }),
  setShowChallengeModal: (show, targetId = null) => set({ showChallengeModal: show, challengeTarget: targetId }),
  setPendingUnoCall: (pending) => set({ pendingUnoCall: pending }),
  
  addAnimatingCard: (cardId) => {
    set((state) => ({
      animatingCards: [...state.animatingCards, cardId],
    }));
  },
  
  removeAnimatingCard: (cardId) => {
    set((state) => ({
      animatingCards: state.animatingCards.filter((id) => id !== cardId),
    }));
  },
  
  clearAnimatingCards: () => set({ animatingCards: [] }),
  
  addToast: (toast) => {
    const id = Math.random().toString(36).substring(2, 9);
    const newToast = { ...toast, id };
    
    set((state) => ({
      toasts: [...state.toasts, newToast],
    }));
    
    if (toast.duration !== 0) {
      setTimeout(() => {
        get().removeToast(id);
      }, toast.duration || 5000);
    }
  },
  
  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },
  
  setShowStartGameAnimation: (show) => set({ showStartGameAnimation: show }),
  
  reset: () => {
    set({
      selectedCardId: null,
      hoveredCardId: null,
      isDragging: false,
      showUnoButton: false,
      showColorPicker: false,
      showChallengeModal: false,
      challengeTarget: null,
      pendingUnoCall: false,
      animatingCards: [],
      toasts: [],
      showStartGameAnimation: false,
    });
  },
}));
