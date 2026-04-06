import { v4 as uuidv4 } from 'uuid';
import { GameState, GameStatus, GamePlayer, Card, RoomSettings } from '@/types';
import { createDeck } from './deck';
import { shuffleDeck, drawCards } from './shuffle';

export function createInitialGameState(
  roomId: string,
  players: GamePlayer[],
  settings: RoomSettings
): GameState {
  const deck = shuffleDeck(createDeck());
  
  const cardsPerPlayer = 7;
  const playersWithHands = players.map((player, index) => {
    const hand = deck.slice(index * cardsPerPlayer, (index + 1) * cardsPerPlayer);
    return {
      ...player,
      hand,
      hasDeclaredUno: false,
      consecutiveTimeouts: 0,
    };
  });
  
  const remainingDeck = deck.slice(players.length * cardsPerPlayer);
  
  let discardPile: Card[] = [];
  let firstCard = remainingDeck.shift()!;
  
  while (firstCard.value === '+4' || firstCard.value === '+2' || firstCard.value === 'skip' || firstCard.value === 'reverse') {
    remainingDeck.push(firstCard);
    const shuffled = shuffleDeck(remainingDeck);
    discardPile.push(shuffled.shift()!);
    remainingDeck.length = 0;
    remainingDeck.push(...shuffled.slice(1));
    firstCard = remainingDeck.shift()!;
  }
  
  discardPile = [firstCard];
  
  const initialColor = firstCard.color === 'wild' ? 'red' : firstCard.color;
  
  const startingPlayerIndex = Math.floor(Math.random() * players.length);
  
  return {
    id: uuidv4(),
    roomId,
    status: 'STARTED',
    deck: remainingDeck,
    discardPile,
    players: playersWithHands,
    currentPlayerIndex: startingPlayerIndex,
    direction: 1,
    currentColor: initialColor,
    effectStack: { type: null, count: 0 },
    unoCalls: [],
    turnStartTime: Date.now(),
    turnDuration: settings.turnTimer,
    winner: null,
    rankings: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function transitionToStatus(
  gameState: GameState,
  newStatus: GameStatus
): GameState {
  return {
    ...gameState,
    status: newStatus,
    updatedAt: new Date().toISOString(),
  };
}

export function isValidTransition(
  fromStatus: GameStatus,
  toStatus: GameStatus
): boolean {
  const validTransitions: Record<GameStatus, GameStatus[]> = {
    WAITING: ['STARTED'],
    STARTED: ['IN_TURN', 'FINISHED'],
    IN_TURN: ['IN_TURN', 'RESOLVING_EFFECTS', 'FINISHED'],
    RESOLVING_EFFECTS: ['IN_TURN', 'FINISHED'],
    FINISHED: [],
  };
  
  return validTransitions[fromStatus]?.includes(toStatus) ?? false;
}

export function getNextTurnPlayer(
  gameState: GameState
): { playerId: string; playerIndex: number } {
  const { currentPlayerIndex, players, direction } = gameState;
  const nextIndex = (currentPlayerIndex + direction + players.length) % players.length;
  
  return {
    playerId: players[nextIndex].id,
    playerIndex: nextIndex,
  };
}

export function isGameOver(gameState: GameState): boolean {
  return gameState.status === 'FINISHED';
}

export function getWinner(gameState: GameState): GamePlayer | null {
  if (!gameState.winner) return null;
  return gameState.players.find(p => p.id === gameState.winner) || null;
}

export function getCurrentPlayer(gameState: GameState): GamePlayer {
  return gameState.players[gameState.currentPlayerIndex];
}

export function getTopCard(gameState: GameState): Card {
  return gameState.discardPile[gameState.discardPile.length - 1];
}

export function canPlayerAct(
  gameState: GameState,
  playerId: string
): boolean {
  const currentPlayer = getCurrentPlayer(gameState);
  return currentPlayer.id === playerId && 
    (gameState.status === 'IN_TURN' || gameState.status === 'RESOLVING_EFFECTS');
}

export function getTimeRemaining(gameState: GameState): number | null {
  if (!gameState.turnDuration) return null;
  
  const elapsed = Date.now() - gameState.turnStartTime;
  const remaining = gameState.turnDuration * 1000 - elapsed;
  
  return Math.max(0, remaining);
}

export function isTurnTimedOut(gameState: GameState): boolean {
  const remaining = getTimeRemaining(gameState);
  return remaining !== null && remaining <= 0;
}

export function resetGameForNewRound(gameState: GameState): GameState {
  const newDeck = shuffleDeck(createDeck());
  
  const cardsPerPlayer = 7;
  const updatedPlayers = gameState.players.map((player, index) => ({
    ...player,
    hand: newDeck.slice(index * cardsPerPlayer, (index + 1) * cardsPerPlayer),
    hasDeclaredUno: false,
    consecutiveTimeouts: 0,
  }));
  
  const remainingDeck = newDeck.slice(gameState.players.length * cardsPerPlayer);
  
  let discardPile: Card[] = [];
  let firstCard = remainingDeck.shift()!;
  
  while (firstCard.value === '+4' || firstCard.value === '+2' || firstCard.value === 'skip' || firstCard.value === 'reverse') {
    remainingDeck.push(firstCard);
    const shuffled = shuffleDeck(remainingDeck);
    discardPile.push(shuffled.shift()!);
    remainingDeck.length = 0;
    remainingDeck.push(...shuffled.slice(1));
    firstCard = remainingDeck.shift()!;
  }
  
  discardPile = [firstCard];
  
  const initialColor = firstCard.color === 'wild' ? 'red' : firstCard.color;
  const startingPlayerIndex = (gameState.players.findIndex(p => p.id === gameState.winner) + 1) % gameState.players.length;
  
  return {
    ...gameState,
    status: 'STARTED',
    deck: remainingDeck,
    discardPile,
    players: updatedPlayers,
    currentPlayerIndex: startingPlayerIndex,
    direction: 1,
    currentColor: initialColor,
    effectStack: { type: null, count: 0 },
    unoCalls: [],
    turnStartTime: Date.now(),
    winner: null,
    rankings: [],
    updatedAt: new Date().toISOString(),
  };
}

export function validateGameState(gameState: GameState): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (gameState.deck.length < 0) {
    errors.push('Invalid deck size');
  }
  
  if (gameState.discardPile.length === 0) {
    errors.push('Empty discard pile');
  }
  
  if (gameState.currentPlayerIndex < 0 || gameState.currentPlayerIndex >= gameState.players.length) {
    errors.push('Invalid current player index');
  }
  
  for (const player of gameState.players) {
    if (player.hand.length === 0 && gameState.status !== 'FINISHED') {
      errors.push(`Player ${player.id} has empty hand but game not finished`);
    }
  }
  
  const allCards = [
    ...gameState.deck,
    ...gameState.discardPile,
    ...gameState.players.flatMap(p => p.hand),
  ];
  
  const cardIds = new Set<string>();
  for (const card of allCards) {
    if (cardIds.has(card.id)) {
      errors.push(`Duplicate card ID: ${card.id}`);
    }
    cardIds.add(card.id);
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}
