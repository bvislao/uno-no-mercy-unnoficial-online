import { Card, GameState, GamePlayer, CardColor } from '@/types';

export interface EffectResult {
  skipNextPlayer: boolean;
  reverseDirection: boolean;
  addToStack: '+2' | '+4' | null;
  swapHands: boolean;
  swapDirection: 'left' | 'right' | null;
  newDirection: 1 | -1;
  nextPlayerIndex: number;
}

export function resolveEffect(
  gameState: GameState,
  playedCard: Card
): EffectResult {
  const players = gameState.players;
  const playerCount = players.length;
  const currentIndex = gameState.currentPlayerIndex;
  const currentDirection = gameState.direction;

  let skipNextPlayer = false;
  let reverseDirection = false;
  let addToStack: '+2' | '+4' | null = null;
  let swapHands = false;
  let swapDirection: 'left' | 'right' | null = null;

  switch (playedCard.value) {
    case 'skip':
      skipNextPlayer = true;
      break;
      
    case 'reverse':
      if (playerCount === 2) {
        skipNextPlayer = true;
      } else {
        reverseDirection = true;
      }
      break;
      
    case '+2':
      addToStack = '+2';
      break;
      
    case '+4':
      addToStack = '+4';
      break;
      
    case '7':
      swapHands = true;
      break;
      
    case '0':
      swapHands = true;
      swapDirection = 'left';
      break;
  }

  let newDirection = currentDirection;
  if (reverseDirection) {
    newDirection = currentDirection === 1 ? -1 : 1;
  }

  const nextPlayerIndex = getNextPlayerIndex(
    currentIndex,
    playerCount,
    newDirection,
    skipNextPlayer ? 2 : 1
  );

  return {
    skipNextPlayer,
    reverseDirection,
    addToStack,
    swapHands,
    swapDirection,
    newDirection,
    nextPlayerIndex,
  };
}

export function getNextPlayerIndex(
  currentIndex: number,
  playerCount: number,
  direction: 1 | -1,
  skipCount: number = 1
): number {
  let nextIndex = currentIndex;
  
  for (let i = 0; i < skipCount; i++) {
    nextIndex = (nextIndex + direction + playerCount) % playerCount;
  }
  
  return nextIndex;
}

export function applyEffectStack(
  gameState: GameState,
  playerId: string,
  canStack: boolean
): { cardsToDraw: number; stackCleared: boolean } {
  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  
  if (currentPlayer.id !== playerId) {
    return { cardsToDraw: 0, stackCleared: false };
  }
  
  const effectStack = gameState.effectStack;
  
  if (effectStack.type === null) {
    return { cardsToDraw: 0, stackCleared: true };
  }
  
  if (canStack) {
    return { cardsToDraw: 0, stackCleared: false };
  }
  
  const cardsToDraw = effectStack.count;
  return { cardsToDraw, stackCleared: true };
}

export function updateEffectStack(
  currentStack: { type: '+2' | '+4' | null; count: number },
  playedCard: Card
): { type: '+2' | '+4' | null; count: number } {
  if (playedCard.value === '+2') {
    if (currentStack.type === '+2') {
      return { type: '+2', count: currentStack.count + 2 };
    }
    return { type: '+2', count: 2 };
  }
  
  if (playedCard.value === '+4') {
    if (currentStack.type === '+4') {
      return { type: '+4', count: currentStack.count + 4 };
    }
    return { type: '+4', count: 4 };
  }
  
  return currentStack;
}

export function swapHandsBetweenPlayers(
  players: GamePlayer[],
  player1Id: string,
  player2Id: string
): GamePlayer[] {
  const player1Index = players.findIndex(p => p.id === player1Id);
  const player2Index = players.findIndex(p => p.id === player2Id);
  
  if (player1Index === -1 || player2Index === -1) {
    return players;
  }
  
  const player1Hand = players[player1Index].hand;
  const player2Hand = players[player2Index].hand;
  
  return players.map((player, index) => {
    if (index === player1Index) {
      return { ...player, hand: player2Hand };
    }
    if (index === player2Index) {
      return { ...player, hand: player1Hand };
    }
    return player;
  });
}

export function applySevenZeroRule(
  players: GamePlayer[],
  playedCard: Card,
  currentPlayerId: string
): GamePlayer[] {
  if (playedCard.value !== '7' && playedCard.value !== '0') {
    return players;
  }
  
  const currentIndex = players.findIndex(p => p.id === currentPlayerId);
  if (currentIndex === -1) return players;
  
  if (playedCard.value === '7') {
    const possibleTargets = players
      .filter((_, i) => i !== currentIndex)
      .map(p => p.id);
    
    if (possibleTargets.length === 0) return players;
    
    const randomTarget = possibleTargets[Math.floor(Math.random() * possibleTargets.length)];
    return swapHandsBetweenPlayers(players, currentPlayerId, randomTarget);
  }
  
  if (playedCard.value === '0' && players.length >= 2) {
    const leftIndex = (currentIndex - 1 + players.length) % players.length;
    return swapHandsBetweenPlayers(players, currentPlayerId, players[leftIndex].id);
  }
  
  return players;
}

export function getCurrentColor(topCard: Card, chosenColor?: CardColor): CardColor {
  if (topCard.color === 'wild') {
    return chosenColor || 'red';
  }
  return topCard.color;
}

export function getEffectDescription(effect: '+2' | '+4'): string {
  if (effect === '+2') {
    return 'Stack +2';
  }
  return 'Stack +4';
}

export function getEffectStackDescription(
  type: '+2' | '+4' | null,
  count: number
): string | null {
  if (type === null) return null;
  return `${type}: ${count} cards`;
}
