'use client';

import { motion } from 'framer-motion';
import { cn, getCardColor } from '@/lib/utils';
import { Card as CardType } from '@/types';

interface CardProps {
  card: CardType;
  isSelected?: boolean;
  isPlayable?: boolean;
  isHovered?: boolean;
  isDisabled?: boolean;
  isFaceDown?: boolean;
  onClick?: () => void;
  onDoubleClick?: () => void;
  onHover?: (hovered: boolean) => void;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const VALUE_DISPLAY: Record<string, string> = {
  skip: '⊘',
  reverse: '⇄',
  '+2': '+2',
  '+4': '+4',
  wild: '',
};

export function Card({
  card,
  isSelected = false,
  isPlayable = false,
  isHovered = false,
  isDisabled = false,
  isFaceDown = false,
  onClick,
  onDoubleClick,
  onHover,
  size = 'md',
  className,
}: CardProps) {
  const sizes = {
    sm: 'w-16 h-24',
    md: 'w-20 h-28',
    lg: 'w-24 h-32',
  };

  const handleClick = () => {
    if (!isDisabled && isPlayable) {
      onClick?.();
    }
  };

  const handleDoubleClick = () => {
    if (!isDisabled && isPlayable) {
      onDoubleClick?.();
    }
  };

  const handleMouseEnter = () => onHover?.(true);
  const handleMouseLeave = () => onHover?.(false);

  if (isFaceDown) {
    return (
      <motion.div
        whileHover={{ scale: 1.02 }}
        className={cn(
          sizes[size],
          'relative rounded-xl bg-gradient-to-br from-[#1a1a2e] to-[#16213e]',
          'border-2 border-white/20 shadow-lg',
          'flex items-center justify-center overflow-hidden',
          className
        )}
      >
        <div className="absolute inset-0 opacity-20">
          <svg className="w-full h-full" viewBox="0 0 100 100">
            <defs>
              <pattern id={`grid-${card.id}`} width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="currentColor" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="100" height="100" fill={`url(#grid-${card.id})`} />
          </svg>
        </div>
        <div className="absolute inset-2 rounded-lg border border-white/10 flex items-center justify-center">
          <span className="text-2xl font-bold text-white/30">UNO</span>
        </div>
      </motion.div>
    );
  }

  const cardColor = getCardColor(card.color);
  const gradientClass = getGradientClass(card.color);

  return (
    <motion.div
      whileHover={isPlayable && !isDisabled ? { scale: 1.08, y: -8 } : {}}
      whileTap={isPlayable && !isDisabled ? { scale: 0.95 } : {}}
      animate={{
        scale: isSelected ? 1.1 : 1,
        y: isSelected ? -16 : 0,
        boxShadow: isSelected
          ? `0 0 20px ${cardColor}80`
          : isPlayable && !isDisabled
          ? `0 0 10px ${cardColor}40`
          : '0 4px 12px rgba(0,0,0,0.3)',
      }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={cn(
        sizes[size],
        'relative rounded-xl cursor-pointer',
        'flex flex-col items-center justify-center',
        'border-2 transition-all duration-200',
        isDisabled && 'opacity-50 cursor-not-allowed',
        isPlayable && !isDisabled && 'cursor-pointer',
        !isPlayable && !isDisabled && 'opacity-70',
        className
      )}
      style={{
        background: `linear-gradient(135deg, ${cardColor}, ${cardColor}dd)`,
        borderColor: cardColor,
      }}
    >
      <div className={cn('absolute inset-0 rounded-xl bg-gradient-to-br opacity-90', gradientClass)} />
      
      <div className="absolute top-1 left-2">
        <CardValueDisplay value={card.value} color="white" />
      </div>
      
      <div className="relative z-10">
        {card.value === 'wild' || card.value === '+4' ? (
          <WildCardSymbol />
        ) : (
          <CardValueDisplay value={card.value} color="white" size={size === 'lg' ? 'lg' : 'md'} />
        )}
      </div>
      
      <div className="absolute bottom-1 right-2 rotate-180">
        <CardValueDisplay value={card.value} color="white" />
      </div>
      
      {!isPlayable && !isDisabled && (
        <div className="absolute inset-0 rounded-xl bg-black/20" />
      )}
    </motion.div>
  );
}

function CardValueDisplay({ value, color, size = 'md' }: { value: string; color: string; size?: 'sm' | 'md' | 'lg' }) {
  const displayValue = VALUE_DISPLAY[value] || value;
  
  const sizes = {
    sm: 'text-sm',
    md: 'text-lg',
    lg: 'text-2xl',
  };

  return (
    <span className={cn('font-bold', sizes[size])} style={{ color }}>
      {displayValue}
    </span>
  );
}

function WildCardSymbol() {
  return (
    <div className="relative w-16 h-16">
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <circle cx="25" cy="25" r="20" fill="#ef4444" />
        <circle cx="75" cy="25" r="20" fill="#3b82f6" />
        <circle cx="25" cy="75" r="20" fill="#eab308" />
        <circle cx="75" cy="75" r="20" fill="#22c55e" />
      </svg>
    </div>
  );
}

function getGradientClass(color: string): string {
  const gradients: Record<string, string> = {
    red: 'from-red-400/30 to-red-600/30',
    blue: 'from-blue-400/30 to-blue-600/30',
    green: 'from-green-400/30 to-green-600/30',
    yellow: 'from-yellow-300/30 to-yellow-500/30',
    wild: 'from-purple-400/30 via-pink-400/30 to-purple-600/30',
  };
  return gradients[color] || gradients.wild;
}

export default Card;
