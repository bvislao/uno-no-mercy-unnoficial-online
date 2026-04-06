import { v4 as uuidv4 } from 'uuid';
import { Card, CardColor, CardValue, CardType } from '@/types';

const COLORS: CardColor[] = ['red', 'blue', 'green', 'yellow'];
const NUMBER_VALUES: CardValue[] = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const ACTION_VALUES: CardValue[] = ['skip', 'reverse', '+2'];
const WILD_VALUES: CardValue[] = ['wild', '+4'];

function createCard(color: CardColor, value: CardValue): Card {
  const type: CardType = 
    value === 'wild' || value === '+4' ? 'wild' :
    NUMBER_VALUES.includes(value) ? 'number' : 'action';
  
  return {
    id: uuidv4(),
    color,
    value,
    type,
  };
}

export function createDeck(): Card[] {
  const deck: Card[] = [];

  for (const color of COLORS) {
    deck.push(createCard(color, '0'));
    
    for (let i = 0; i < 2; i++) {
      for (const value of NUMBER_VALUES.slice(1)) {
        deck.push(createCard(color, value));
      }
      
      for (const value of ACTION_VALUES) {
        deck.push(createCard(color, value));
      }
    }
  }

  for (const value of WILD_VALUES) {
    for (let i = 0; i < 4; i++) {
      deck.push(createCard('wild', value));
    }
  }

  return deck;
}

export function getDeckSize(): number {
  return 108;
}

export function validateDeck(deck: Card[]): boolean {
  if (deck.length !== 108) return false;
  
  const colorCounts: Record<CardColor, number> = {
    red: 0,
    blue: 0,
    green: 0,
    yellow: 0,
    wild: 0,
  };

  for (const card of deck) {
    colorCounts[card.color]++;
  }

  const expectedColorCount = 25;
  for (const color of COLORS) {
    if (colorCounts[color] !== expectedColorCount) return false;
  }
  
  if (colorCounts.wild !== 8) return false;
  
  return true;
}
