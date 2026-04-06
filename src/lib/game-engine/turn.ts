import { v4 as uuidv4 } from 'uuid';
import { Card, GameState, GamePlayer, CardColor, EffectStack, UnoCall } from '@/types';
import { canPlayCard, getPlayableCards, findFirstPlayableCard } from './validation';
import { resolveEffect, getNextPlayerIndex, updateEffectStack, applySevenZeroRule } from './effects';
import { drawCards, reshuffleDiscardIntoDeck } from './shuffle';

export interface TurnAction {
  type: 'play_card' | 'draw_card' | 'pass' | 'timeout';
  playerId: string;
  cardId?: string;
  chosenColor?: CardColor;
}

export function processTurn(
  gameState: GameState,
  action: TurnAction
): { newGameState: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  const newGameState = { ...gameState };
  
  const currentPlayer = newGameState.players[newGameState.currentPlayerIndex];
  
  if (currentPlayer.id !== action.playerId) {
    throw new Error('Not the current player');
  }
  
  switch (action.type) {
    case 'play_card':
      return playCard(newGameState, action.playerId, action.cardId!, action.chosenColor);
      
    case 'draw_card':
      return drawCard(newGameState, action.playerId);
      
    case 'pass':
      return passTurn(newGameState, action.playerId);
      
    case 'timeout':
      return handleTimeout(newGameState, action.playerId);
  }
}

export function playCard(
  gameState: GameState,
  playerId: string,
  cardId: string,
  chosenColor?: CardColor
): { newGameState: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  const newGameState = JSON.parse(JSON.stringify(gameState)) as GameState;
  
  const playerIndex = newGameState.players.findIndex(p => p.id === playerId);
  if (playerIndex === -1) {
    throw new Error('Player not found');
  }
  
  const player = newGameState.players[playerIndex];
  const cardIndex = player.hand.findIndex(c => c.id === cardId);
  
  if (cardIndex === -1) {
    throw new Error('Card not found in hand');
  }
  
  const card = player.hand[cardIndex];
  const topCard = newGameState.discardPile[newGameState.discardPile.length - 1];
  
  if (!canPlayCard(card, topCard, newGameState.currentColor)) {
    if (newGameState.effectStack.type !== null) {
      const canStack = card.value === newGameState.effectStack.type;
      if (!canStack) {
        throw new Error('Cannot play this card - must stack or draw');
      }
    } else {
      throw new Error('Card cannot be played');
    }
  }
  
  player.hand.splice(cardIndex, 1);
  
  newGameState.discardPile.push(card);
  
  if (card.color === 'wild' && chosenColor) {
    newGameState.currentColor = chosenColor;
  } else if (card.color !== 'wild') {
    newGameState.currentColor = card.color;
  }
  
  const effectResult = resolveEffect(newGameState, card);
  
  newGameState.direction = effectResult.newDirection;
  
  if (effectResult.addToStack) {
    newGameState.effectStack = updateEffectStack(newGameState.effectStack, card);
  }
  
  newGameState.players = applySevenZeroRule(
    newGameState.players,
    card,
    playerId
  );
  
  events.push({
    id: uuidv4(),
    type: 'card_played',
    playerId,
    card,
    timestamp: new Date().toISOString(),
  });
  
  if (player.hand.length === 1) {
    const unoCall: UnoCall = {
      playerId,
      timestamp: Date.now(),
    };
    newGameState.unoCalls.push(unoCall);
    player.hasDeclaredUno = false;
    
    events.push({
      id: uuidv4(),
      type: 'uno_called',
      playerId,
      timestamp: new Date().toISOString(),
    });
  }
  
  if (player.hand.length === 0) {
    newGameState.status = 'FINISHED';
    newGameState.winner = playerId;
    newGameState.rankings = getRankings(newGameState.players, playerId);
    
    events.push({
      id: uuidv4(),
      type: 'game_over',
      playerId,
      timestamp: new Date().toISOString(),
    });
    
    return { newGameState, events };
  }
  
  if (effectResult.addToStack) {
    newGameState.status = 'RESOLVING_EFFECTS';
    newGameState.currentPlayerIndex = effectResult.nextPlayerIndex;
    newGameState.turnStartTime = Date.now();
    
    events.push({
      id: uuidv4(),
      type: 'effect_stacked',
      playerId,
      data: { effect: effectResult.addToStack, count: newGameState.effectStack.count },
      timestamp: new Date().toISOString(),
    });
  } else {
    newGameState.status = 'IN_TURN';
    newGameState.currentPlayerIndex = effectResult.nextPlayerIndex;
    newGameState.effectStack = { type: null, count: 0 };
    newGameState.turnStartTime = Date.now();
    
    events.push({
      id: uuidv4(),
      type: 'turn_changed',
      playerId,
      data: { nextPlayerId: newGameState.players[newGameState.currentPlayerIndex].id },
      timestamp: new Date().toISOString(),
    });
  }
  
  return { newGameState, events };
}

export function drawCard(
  gameState: GameState,
  playerId: string
): { newGameState: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  const newGameState = JSON.parse(JSON.stringify(gameState)) as GameState;
  
  const playerIndex = newGameState.players.findIndex(p => p.id === playerId);
  if (playerIndex === -1) {
    throw new Error('Player not found');
  }
  
  const player = newGameState.players[playerIndex];
  
  if (newGameState.effectStack.type !== null) {
    const { cardsToDraw, stackCleared } = applyEffectStackForce(playerId, newGameState.effectStack, false);
    
    let deck = newGameState.deck;
    if (deck.length < cardsToDraw) {
      deck = reshuffleDiscardIntoDeck(newGameState.discardPile, deck);
      newGameState.discardPile = [newGameState.discardPile[newGameState.discardPile.length - 1]];
    }
    
    const { cards, remainingDeck } = drawCards(deck, cardsToDraw);
    player.hand.push(...cards);
    newGameState.deck = remainingDeck;
    
    newGameState.effectStack = { type: null, count: 0 };
    
    events.push({
      id: uuidv4(),
      type: 'cards_drawn',
      playerId,
      data: { count: cardsToDraw, cards },
      timestamp: new Date().toISOString(),
    });
  }
  
  const topCard = newGameState.discardPile[newGameState.discardPile.length - 1];
  let deck = newGameState.deck;
  
  if (deck.length === 0) {
    deck = reshuffleDiscardIntoDeck(newGameState.discardPile, deck);
    newGameState.discardPile = [newGameState.discardPile[newGameState.discardPile.length - 1]];
  }
  
  const { cards, remainingDeck } = drawCards(deck, 1);
  const drawnCard = cards[0];
  
  player.hand.push(drawnCard);
  newGameState.deck = remainingDeck;
  
  events.push({
    id: uuidv4(),
    type: 'cards_drawn',
    playerId,
    data: { count: 1, cards: [drawnCard] },
    timestamp: new Date().toISOString(),
  });
  
  const playableCard = findFirstPlayableCard(player.hand, topCard, newGameState.currentColor);
  
  if (playableCard) {
    const nextPlayerIndex = getNextPlayerIndex(
      newGameState.currentPlayerIndex,
      newGameState.players.length,
      newGameState.direction,
      1
    );
    
    newGameState.currentPlayerIndex = nextPlayerIndex;
    newGameState.status = 'IN_TURN';
    newGameState.turnStartTime = Date.now();
    
    events.push({
      id: uuidv4(),
      type: 'turn_changed',
      playerId,
      data: { nextPlayerId: newGameState.players[newGameState.currentPlayerIndex].id },
      timestamp: new Date().toISOString(),
    });
  } else {
    const nextPlayerIndex = getNextPlayerIndex(
      newGameState.currentPlayerIndex,
      newGameState.players.length,
      newGameState.direction,
      1
    );
    
    newGameState.currentPlayerIndex = nextPlayerIndex;
    newGameState.status = 'IN_TURN';
    newGameState.turnStartTime = Date.now();
    
    events.push({
      id: uuidv4(),
      type: 'turn_changed',
      playerId,
      data: { nextPlayerId: newGameState.players[newGameState.currentPlayerIndex].id },
      timestamp: new Date().toISOString(),
    });
  }
  
  return { newGameState, events };
}

function passTurn(
  gameState: GameState,
  playerId: string
): { newGameState: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  const newGameState = JSON.parse(JSON.stringify(gameState)) as GameState;
  
  const currentPlayer = newGameState.players[newGameState.currentPlayerIndex];
  
  if (newGameState.effectStack.type !== null) {
    const { cardsToDraw, stackCleared } = applyEffectStackForce(playerId, newGameState.effectStack, false);
    
    if (!stackCleared) {
      let deck = newGameState.deck;
      if (deck.length < cardsToDraw) {
        deck = reshuffleDiscardIntoDeck(newGameState.discardPile, deck);
        newGameState.discardPile = [newGameState.discardPile[newGameState.discardPile.length - 1]];
      }
      
      const { cards, remainingDeck } = drawCards(deck, cardsToDraw);
      currentPlayer.hand.push(...cards);
      newGameState.deck = remainingDeck;
      
      newGameState.effectStack = { type: null, count: 0 };
      
      events.push({
        id: uuidv4(),
        type: 'cards_drawn',
        playerId,
        data: { count: cardsToDraw, cards },
        timestamp: new Date().toISOString(),
      });
    }
  }
  
  const nextPlayerIndex = getNextPlayerIndex(
    newGameState.currentPlayerIndex,
    newGameState.players.length,
    newGameState.direction,
    1
  );
  
  newGameState.currentPlayerIndex = nextPlayerIndex;
  newGameState.status = 'IN_TURN';
  newGameState.turnStartTime = Date.now();
  
  events.push({
    id: uuidv4(),
    type: 'turn_changed',
    playerId,
    data: { nextPlayerId: newGameState.players[newGameState.currentPlayerIndex].id },
    timestamp: new Date().toISOString(),
  });
  
  return { newGameState, events };
}

function handleTimeout(
  gameState: GameState,
  playerId: string
): { newGameState: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  const newGameState = JSON.parse(JSON.stringify(gameState)) as GameState;
  
  const playerIndex = newGameState.players.findIndex(p => p.id === playerId);
  if (playerIndex === -1) {
    throw new Error('Player not found');
  }
  
  const player = newGameState.players[playerIndex];
  player.consecutiveTimeouts++;
  
  if (player.consecutiveTimeouts >= 3) {
    newGameState.status = 'FINISHED';
    newGameState.winner = null;
    newGameState.rankings = newGameState.players
      .filter(p => p.id !== playerId)
      .map(p => p.id);
    
    events.push({
      id: uuidv4(),
      type: 'game_over',
      playerId,
      data: { reason: 'timeout_forfeit', forfeitedPlayerId: playerId },
      timestamp: new Date().toISOString(),
    });
    
    return { newGameState, events };
  }
  
  const topCard = newGameState.discardPile[newGameState.discardPile.length - 1];
  const playableCards = getPlayableCards(player.hand, topCard, newGameState.currentColor);
  
  if (playableCards.length > 0) {
    const cardToPlay = playableCards[0];
    return playCard(newGameState, playerId, cardToPlay.id);
  } else {
    return drawCard(newGameState, playerId);
  }
}

function applyEffectStackForce(
  playerId: string,
  effectStack: EffectStack,
  canStack: boolean
): { cardsToDraw: number; stackCleared: boolean } {
  if (effectStack.type === null) {
    return { cardsToDraw: 0, stackCleared: true };
  }
  
  if (canStack) {
    return { cardsToDraw: 0, stackCleared: false };
  }
  
  return { cardsToDraw: effectStack.count, stackCleared: true };
}

function getRankings(players: GamePlayer[], winnerId: string): string[] {
  const sorted = [...players]
    .filter(p => p.id !== winnerId)
    .sort((a, b) => a.hand.length - b.hand.length);
  
  return [winnerId, ...sorted.map(p => p.id)];
}

export function declareUno(gameState: GameState, playerId: string): GameState {
  const newGameState = JSON.parse(JSON.stringify(gameState)) as GameState;
  const player = newGameState.players.find(p => p.id === playerId);
  
  if (!player || player.hand.length !== 1) {
    throw new Error('Cannot declare UNO - must have exactly 1 card');
  }
  
  player.hasDeclaredUno = true;
  
  const unoCall: UnoCall = {
    playerId,
    timestamp: Date.now(),
  };
  newGameState.unoCalls.push(unoCall);
  
  return newGameState;
}

export function challengeUno(
  gameState: GameState,
  challengerId: string,
  targetId: string
): { newGameState: GameState; success: boolean; cardsDrawn: number } {
  const newGameState = JSON.parse(JSON.stringify(gameState)) as GameState;
  
  const target = newGameState.players.find(p => p.id === targetId);
  const challenger = newGameState.players.find(p => p.id === challengerId);
  
  if (!target || !challenger) {
    throw new Error('Player not found');
  }
  
  const recentUnoCall = newGameState.unoCalls.find(
    call => call.playerId === targetId && Date.now() - call.timestamp < 3000
  );
  
  if (!recentUnoCall && !target.hasDeclaredUno) {
    return { newGameState, success: false, cardsDrawn: 0 };
  }
  
  const hasValidCard = target.hand.some(card => {
    const topCard = newGameState.discardPile[newGameState.discardPile.length - 1];
    return canPlayCard(card, topCard, newGameState.currentColor);
  });
  
  if (hasValidCard || target.hand.length > 1) {
    const cardsToDraw = 4;
    let deck = newGameState.deck;
    
    if (deck.length < cardsToDraw) {
      deck = reshuffleDiscardIntoDeck(newGameState.discardPile, deck);
      newGameState.discardPile = [newGameState.discardPile[newGameState.discardPile.length - 1]];
    }
    
    const { cards, remainingDeck } = drawCards(deck, cardsToDraw);
    target.hand.push(...cards);
    newGameState.deck = remainingDeck;
    
    target.hasDeclaredUno = false;
    
    return { newGameState, success: true, cardsDrawn: cardsToDraw };
  }
  
  return { newGameState, success: false, cardsDrawn: 0 };
}

export function checkUnoPenalty(gameState: GameState, playerId: string): GameState {
  const newGameState = JSON.parse(JSON.stringify(gameState)) as GameState;
  const player = newGameState.players.find(p => p.id === playerId);
  
  if (!player) return newGameState;
  
  if (player.hand.length === 1 && !player.hasDeclaredUno) {
    const recentCall = newGameState.unoCalls.find(
      call => call.playerId === playerId && Date.now() - call.timestamp < 3000
    );
    
    if (!recentCall) {
      const cardsToDraw = 4;
      let deck = newGameState.deck;
      
      if (deck.length < cardsToDraw) {
        deck = reshuffleDiscardIntoDeck(newGameState.discardPile, deck);
        newGameState.discardPile = [newGameState.discardPile[newGameState.discardPile.length - 1]];
      }
      
      const { cards, remainingDeck } = drawCards(deck, cardsToDraw);
      player.hand.push(...cards);
      newGameState.deck = remainingDeck;
    }
  }
  
  return newGameState;
}

interface GameEvent {
  id: string;
  type: string;
  playerId: string;
  data?: Record<string, unknown>;
  card?: Card;
  timestamp: string;
}
