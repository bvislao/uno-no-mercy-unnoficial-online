import { Card } from '@/types';

export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck];
  
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  
  return shuffled;
}

export function shuffleWithSeed(deck: Card[], seed: number): Card[] {
  const shuffled = [...deck];
  let random = seed;
  
  function nextRandom(): number {
    random = (random * 1103515245 + 12345) & 0x7fffffff;
    return random / 0x7fffffff;
  }
  
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandom() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  
  return shuffled;
}

export function cutDeck(deck: Card[], cutIndex: number): Card[] {
  if (cutIndex < 0 || cutIndex >= deck.length) {
    throw new Error('Invalid cut index');
  }
  
  return [...deck.slice(cutIndex), ...deck.slice(0, cutIndex)];
}

export function drawCards(deck: Card[], count: number): { cards: Card[]; remainingDeck: Card[] } {
  if (count < 0 || count > deck.length) {
    throw new Error('Invalid draw count');
  }
  
  const cards = deck.slice(0, count);
  const remainingDeck = deck.slice(count);
  
  return { cards, remainingDeck };
}

export function getTopCardFromDeck(deck: Card[]): Card | null {
  return deck.length > 0 ? deck[0] : null;
}

export function reshuffleDiscardIntoDeck(discardPile: Card[], deck: Card[]): Card[] {
  if (discardPile.length === 0) return deck;
  
  const topCard = discardPile[discardPile.length - 1];
  const otherCards = discardPile.slice(0, -1);
  
  return shuffleDeck([...deck, ...otherCards]);
}
