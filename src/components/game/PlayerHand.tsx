'use client';

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import Card from './Card';
import { Card as CardType, GamePlayer } from '@/types';
import { getPlayableCards } from '@/lib/game-engine/validation';

interface PlayerHandProps {
  player: GamePlayer;
  isCurrentPlayer?: boolean;
  isMyHand?: boolean;
  topCard?: CardType;
  currentColor?: string;
  selectedCardId?: string | null;
  hoveredCardId?: string | null;
  onCardClick?: (card: CardType) => void;
  onCardDoubleClick?: (card: CardType) => void;
  onCardHover?: (cardId: string | null) => void;
  canPlayCards?: boolean;
  className?: string;
}

export function PlayerHand({
  player,
  isCurrentPlayer = false,
  isMyHand = false,
  topCard,
  currentColor,
  selectedCardId,
  hoveredCardId,
  onCardClick,
  onCardDoubleClick,
  onCardHover,
  canPlayCards = false,
  className,
}: PlayerHandProps) {
  const playableCardIds = useMemo(() => {
    if (!topCard || !currentColor || !canPlayCards) return new Set<string>();
    const playable = getPlayableCards(player.hand, topCard, currentColor as any);
    return new Set(playable.map((c) => c.id));
  }, [player.hand, topCard, currentColor, canPlayCards]);

  const cardWidth = 80;
  const cardGap = 8;
  const maxVisibleCards = 10;
  const totalWidth = player.hand.length * (cardWidth + cardGap);

  return (
    <div className={cn('relative', className)}>
      <motion.div
        initial={false}
        animate={{
          boxShadow: isCurrentPlayer
            ? '0 0 30px rgba(6, 182, 212, 0.5)'
            : '0 4px 20px rgba(0, 0, 0, 0.3)',
        }}
        className={cn(
          'relative px-4 py-3 rounded-2xl',
          'bg-gradient-to-b from-[#1a1a2e]/90 to-[#16213e]/90',
          'backdrop-blur-sm border border-white/10',
          isCurrentPlayer && 'ring-2 ring-cyan-500/50'
        )}
      >
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-full animate-pulse"
              style={{ backgroundColor: player.color }}
            />
            <span className="text-white font-medium text-sm">{player.name}</span>
            {player.hasDeclaredUno && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="px-2 py-0.5 bg-green-500 text-white text-xs font-bold rounded-full"
              >
                UNO!
              </motion.span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-white/70 text-sm">{player.hand.length} cards</span>
          </div>
        </div>

        <div
          className="relative overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent"
          style={{ maxWidth: '100%' }}
        >
          <div
            className="flex gap-2"
            style={{
              width: Math.min(totalWidth, maxVisibleCards * (cardWidth + cardGap)),
              transform: player.hand.length > maxVisibleCards ? 'scale(0.9)' : 'scale(1)',
              transformOrigin: 'left center',
            }}
          >
            <AnimatePresence mode="popLayout">
              {player.hand.map((card, index) => {
                const isPlayable = playableCardIds.has(card.id);
                const isSelected = selectedCardId === card.id;
                const isHovered = hoveredCardId === card.id;

                return (
                  <motion.div
                    key={card.id}
                    layout
                    initial={{ opacity: 0, scale: 0.8, y: 20 }}
                    animate={{
                      opacity: 1,
                      scale: 1,
                      y: 0,
                      x: isSelected ? 0 : isHovered && isMyHand ? -4 : 0,
                    }}
                    exit={{ opacity: 0, scale: 0.8, y: -20 }}
                    transition={{
                      type: 'spring',
                      stiffness: 300,
                      damping: 25,
                      delay: index * 0.02,
                    }}
                    className={cn(
                      'shrink-0 transition-transform',
                      isMyHand && isPlayable && 'cursor-pointer',
                      !isMyHand && 'cursor-default'
                    )}
                  >
                    <Card
                      card={card}
                      isSelected={isSelected}
                      isPlayable={isPlayable}
                      isHovered={isHovered}
                      isDisabled={!canPlayCards || !isMyHand}
                      onClick={() => onCardClick?.(card)}
                      onDoubleClick={() => onCardDoubleClick?.(card)}
                      onHover={(hovered) => onCardHover?.(hovered ? card.id : null)}
                      size="sm"
                    />
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {player.hand.length > maxVisibleCards && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-full bg-gradient-to-l from-[#1a1a2e] to-transparent pointer-events-none" />
        )}
      </motion.div>
    </div>
  );
}

export default PlayerHand;
