import { Card, GameState, CardColor, GamePlayer } from '@/types';

export function canPlayCard(card: Card, topCard: Card, currentColor: CardColor): boolean {
  if (card.color === 'wild') return true;
  
  if (card.color === currentColor) return true;
  
  if (card.value === topCard.value) return true;
  
  return false;
}

export function getPlayableCards(hand: Card[], topCard: Card, currentColor: CardColor): Card[] {
  return hand.filter(card => canPlayCard(card, topCard, currentColor));
}

export function hasPlayableCard(hand: Card[], topCard: Card, currentColor: CardColor): boolean {
  return hand.some(card => canPlayCard(card, topCard, currentColor));
}

export function findFirstPlayableCard(hand: Card[], topCard: Card, currentColor: CardColor): Card | null {
  return hand.find(card => canPlayCard(card, topCard, currentColor)) || null;
}

export function canStackEffect(
  card: Card, 
  topCard: Card, 
  effectStack: { type: '+2' | '+4' | null; count: number }
): boolean {
  if (effectStack.type === null) {
    return card.value === '+2' || card.value === '+4';
  }
  
  if (effectStack.type === '+2' && card.value === '+2') {
    return true;
  }
  
  if (effectStack.type === '+4' && card.value === '+4') {
    return true;
  }
  
  return false;
}

export function getStackableCards(
  hand: Card[],
  topCard: Card,
  effectStack: { type: '+2' | '+4' | null; count: number }
): Card[] {
  if (effectStack.type === null) {
    return hand.filter(card => card.value === '+2' || card.value === '+4');
  }
  
  const stackValue = effectStack.type;
  return hand.filter(card => card.value === stackValue);
}

export function canChallengeUno(player: GamePlayer, lastPlayerId: string): boolean {
  return player.hand.length === 1 && player.id !== lastPlayerId;
}

export function validateUnoCall(
  player: GamePlayer, 
  expectedHandSize: number
): { valid: boolean; shouldHaveCards: number; penalty: number } {
  if (expectedHandSize === 1 && !player.hasDeclaredUno) {
    return { valid: false, shouldHaveCards: 1, penalty: 4 };
  }
  
  if (player.hasDeclaredUno && expectedHandSize > 1) {
    return { valid: false, shouldHaveCards: expectedHandSize, penalty: 4 };
  }
  
  return { valid: true, shouldHaveCards: expectedHandSize, penalty: 0 };
}

export function canDrawInsteadOfPlaying(
  hand: Card[],
  topCard: Card,
  currentColor: CardColor,
  hasDrawnThisTurn: boolean
): boolean {
  if (hasDrawnThisTurn) return false;
  return !hasPlayableCard(hand, topCard, currentColor);
}

export function getValidColors(card: Card): CardColor[] {
  if (card.color === 'wild') {
    return ['red', 'blue', 'green', 'yellow'];
  }
  return [card.color];
}

export function validateColorChoice(card: Card, chosenColor: CardColor): boolean {
  if (card.color !== 'wild') return card.color === chosenColor;
  return ['red', 'blue', 'green', 'yellow'].includes(chosenColor);
}

export function isValidTurn(
  gameState: GameState,
  playerId: string,
  cardId: string | null
): { valid: boolean; reason?: string } {
  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  
  if (currentPlayer.id !== playerId) {
    return { valid: false, reason: 'Not your turn' };
  }
  
  if (gameState.status !== 'IN_TURN' && gameState.status !== 'RESOLVING_EFFECTS') {
    return { valid: false, reason: 'Game is not in a playable state' };
  }
  
  if (gameState.discardPile.length === 0) {
    return { valid: false, reason: 'No cards in discard pile' };
  }
  
  return { valid: true };
}

export function getTurnTimeoutPenalty(
  consecutiveTimeouts: number
): number {
  if (consecutiveTimeouts >= 3) {
    return -1;
  }
  return 0;
}
