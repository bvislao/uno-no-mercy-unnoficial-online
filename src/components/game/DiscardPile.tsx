'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import Card from './Card';
import { Card as CardType, CardColor } from '@/types';

interface DiscardPileProps {
  discardPile: CardType[];
  currentColor?: CardColor;
  className?: string;
}

export function DiscardPile({ discardPile, currentColor, className }: DiscardPileProps) {
  const topCard = discardPile[discardPile.length - 1];
  const pileHeight = Math.min(discardPile.length, 5);

  if (!topCard) {
    return (
      <div
        className={cn(
          'w-24 h-32 rounded-xl border-2 border-dashed border-white/20',
          'flex items-center justify-center',
          'bg-[#1a1a2e]/50',
          className
        )}
      >
        <span className="text-white/30 text-sm">Discard</span>
      </div>
    );
  }

  return (
    <div className={cn('relative', className)}>
      <div className="relative w-24 h-32">
        {pileHeight > 1 && (
          <div className="absolute inset-0 flex gap-1">
            {Array.from({ length: Math.min(pileHeight - 1, 4) }).map((_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -5, y: -5 }}
                animate={{ opacity: 0.6 - i * 0.1, x: -i * 2, y: -i * 2 }}
                className="absolute inset-0 w-full h-full rounded-xl bg-[#1a1a2e] border border-white/10"
              />
            ))}
          </div>
        )}

        <AnimatePresence mode="popLayout">
          <motion.div
            key={topCard.id}
            initial={{ scale: 1.2, rotateZ: Math.random() * 20 - 10, opacity: 0 }}
            animate={{ scale: 1, rotateZ: 0, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="relative z-10"
          >
            <Card card={topCard} size="md" />
          </motion.div>
        </AnimatePresence>
      </div>

      {currentColor && currentColor !== topCard.color && (
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className={cn(
            'absolute -bottom-4 left-1/2 -translate-x-1/2',
            'px-3 py-1 rounded-full text-xs font-bold text-white',
            'shadow-lg'
          )}
          style={{
            backgroundColor: getColorHex(currentColor),
          }}
        >
          {currentColor.toUpperCase()}
        </motion.div>
      )}
    </div>
  );
}

interface DrawPileProps {
  cardsRemaining: number;
  onClick?: () => void;
  canDraw?: boolean;
  className?: string;
}

export function DrawPile({ cardsRemaining, onClick, canDraw = true, className }: DrawPileProps) {
  const pileLayers = Math.min(cardsRemaining, 10);

  return (
    <motion.button
      whileHover={canDraw ? { scale: 1.05 } : {}}
      whileTap={canDraw ? { scale: 0.95 } : {}}
      onClick={onClick}
      disabled={!canDraw}
      className={cn(
        'relative w-24 h-32 rounded-xl overflow-hidden',
        canDraw && 'cursor-pointer',
        !canDraw && 'cursor-not-allowed',
        className
      )}
    >
      <div className="absolute inset-0 flex flex-col-reverse gap-1 p-2">
        {Array.from({ length: pileLayers }).map((_, i) => (
          <div
            key={i}
            className={cn(
              'w-full h-4 rounded-md',
              'bg-gradient-to-r from-[#1a1a2e] to-[#16213e]',
              'border border-white/10',
              'shadow-sm'
            )}
          />
        ))}
      </div>

      <div className="absolute inset-2 rounded-lg bg-gradient-to-br from-[#1a1a2e] to-[#0a0a0f] border-2 border-white/20 flex items-center justify-center">
        <div className="relative w-16 h-16">
          <svg viewBox="0 0 100 100" className="w-full h-full opacity-50">
            <defs>
              <pattern id="cardPattern" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="currentColor" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="100" height="100" fill="url(#cardPattern)" />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xl font-bold text-white/40">UNO</span>
          </div>
        </div>
      </div>

      <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-[#1a1a2e] rounded-full border border-white/10">
        <span className="text-xs text-white/70 font-mono">{cardsRemaining}</span>
      </div>
    </motion.button>
  );
}

function getColorHex(color: string): string {
  const colors: Record<string, string> = {
    red: '#ef4444',
    blue: '#3b82f6',
    green: '#22c55e',
    yellow: '#eab308',
    wild: '#a855f7',
  };
  return colors[color] || colors.wild;
}

export default DiscardPile;
