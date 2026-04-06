'use client';

import { useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useGameStore, useUIStore, useRoomStore } from '@/store';
import { getCurrentPlayer, getTopCard, getTimeRemaining } from '@/lib/game-engine/state-machine';
import { hasPlayableCard, getPlayableCards } from '@/lib/game-engine/validation';
import Card from './Card';
import PlayerHand from './PlayerHand';
import DiscardPile, { DrawPile } from './DiscardPile';
import TurnTimer from './TurnTimer';
import EffectStackDisplay from './EffectStackDisplay';
import UnoButton from './UnoButton';
import ColorPicker from './ColorPicker';
import { Card as CardType, CardColor, GamePlayer } from '@/types';

interface GameBoardProps {
  onPlayCard: (cardId: string, chosenColor?: CardColor) => void;
  onDrawCard: () => void;
  onDeclareUno: () => void;
  onSelectColor: (color: CardColor) => void;
  className?: string;
}

export function GameBoard({
  onPlayCard,
  onDrawCard,
  onDeclareUno,
  onSelectColor,
  className,
}: GameBoardProps) {
  const { gameState } = useGameStore();
  const { myPlayerId, players: roomPlayers } = useRoomStore();
  const {
    selectedCardId,
    setSelectedCard,
    hoveredCardId,
    setHoveredCard,
    showColorPicker,
    setShowColorPicker,
    showUnoButton,
  } = useUIStore();

  const myPlayer = useMemo(() => {
    if (!gameState || !myPlayerId) return null;
    return gameState.players.find((p) => p.id === myPlayerId);
  }, [gameState, myPlayerId]);

  const currentPlayer = useMemo(() => {
    if (!gameState) return null;
    return getCurrentPlayer(gameState);
  }, [gameState]);

  const isMyTurn = currentPlayer?.id === myPlayerId;
  const topCard = gameState ? getTopCard(gameState) : null;
  const canDraw = isMyTurn && topCard ? !hasPlayableCard(
    myPlayer?.hand || [],
    topCard,
    gameState!.currentColor
  ) : false;

  const playableCards = useMemo(() => {
    if (!gameState || !topCard || !myPlayer) return new Set<string>();
    return new Set(
      getPlayableCards(myPlayer.hand, topCard, gameState.currentColor).map((c) => c.id)
    );
  }, [gameState, topCard, myPlayer]);

  const handleCardClick = useCallback((card: CardType) => {
    if (!isMyTurn || !playableCards.has(card.id)) return;

    if (card.color === 'wild') {
      setSelectedCard(card.id);
      setShowColorPicker(true);
    } else {
      onPlayCard(card.id);
    }
  }, [isMyTurn, playableCards, setSelectedCard, setShowColorPicker, onPlayCard]);

  const handleCardDoubleClick = useCallback((card: CardType) => {
    if (!isMyTurn || !playableCards.has(card.id)) return;
    onPlayCard(card.id);
  }, [isMyTurn, playableCards, onPlayCard]);

  const handleColorSelect = useCallback((color: CardColor) => {
    if (selectedCardId) {
      onPlayCard(selectedCardId, color);
    }
    setSelectedCard(null);
    setShowColorPicker(false);
  }, [selectedCardId, onPlayCard, setSelectedCard, setShowColorPicker]);

  if (!gameState || !myPlayer) {
    return (
      <div className={cn('flex items-center justify-center h-full', className)}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  const otherPlayers = gameState.players.filter((p) => p.id !== myPlayerId);
  const playerCount = gameState.players.length;

  return (
    <div className={cn('relative w-full h-full flex flex-col', className)}>
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0f] via-[#1a1a2e] to-[#0a0a0f]" />
      
      <div className="absolute inset-0 opacity-5">
        <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs>
            <pattern id="gameGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="10" cy="10" r="0.5" fill="currentColor" />
            </pattern>
          </defs>
          <rect width="100" height="100" fill="url(#gameGrid)" />
        </svg>
      </div>

      <div className="relative z-10 flex-1 flex flex-col">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-bold text-white">UNO No Mercy</h2>
            <div className="px-3 py-1 bg-[#1a1a2e] rounded-full border border-white/10">
              <span className="text-sm text-white/70">Room: </span>
              <span className="text-sm font-mono text-cyan-400">{gameState.roomId.slice(0, 6)}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {isMyTurn && <TurnTimer />}
            <EffectStackDisplay effectStack={gameState.effectStack} />
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center gap-8 p-8">
          <div className="relative">
            <DrawPile
              cardsRemaining={gameState.deck.length}
              onClick={onDrawCard}
              canDraw={canDraw}
            />
          </div>

          <motion.div
            key={topCard?.id}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative"
          >
            <DiscardPile
              discardPile={gameState.discardPile}
              currentColor={gameState.currentColor}
            />
          </motion.div>
        </div>

        <div className="flex items-end justify-center pb-8 px-8">
          <div className="w-full max-w-4xl">
            <PlayerHand
              player={myPlayer}
              isCurrentPlayer={isMyTurn}
              isMyHand={true}
              topCard={topCard || undefined}
              currentColor={gameState.currentColor}
              selectedCardId={selectedCardId}
              hoveredCardId={hoveredCardId}
              onCardClick={handleCardClick}
              onCardDoubleClick={handleCardDoubleClick}
              onCardHover={setHoveredCard}
              canPlayCards={isMyTurn}
            />
            
            {showUnoButton && isMyTurn && (
              <UnoButton onClick={onDeclareUno} />
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showColorPicker && (
          <ColorPicker
            onSelectColor={handleColorSelect}
            onClose={() => {
              setSelectedCard(null);
              setShowColorPicker(false);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default GameBoard;
