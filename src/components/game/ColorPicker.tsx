'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { CardColor } from '@/types';
import { X } from 'lucide-react';

interface ColorPickerProps {
  onSelectColor: (color: CardColor) => void;
  onClose: () => void;
  className?: string;
}

const COLORS: { color: CardColor; name: string; gradient: string }[] = [
  { color: 'red', name: 'Red', gradient: 'from-red-500 to-red-600' },
  { color: 'blue', name: 'Blue', gradient: 'from-blue-500 to-blue-600' },
  { color: 'green', name: 'Green', gradient: 'from-green-500 to-green-600' },
  { color: 'yellow', name: 'Yellow', gradient: 'from-yellow-400 to-yellow-500' },
];

export function ColorPicker({ onSelectColor, onClose, className }: ColorPickerProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'relative p-6 rounded-2xl',
          'bg-gradient-to-b from-[#1a1a2e] to-[#0a0a0f]',
          'border border-white/20 shadow-2xl',
          className
        )}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-1 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-xl font-bold text-white text-center mb-6">
          Choose a Color
        </h3>

        <div className="grid grid-cols-2 gap-4">
          {COLORS.map(({ color, name, gradient }) => (
            <motion.button
              key={color}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onSelectColor(color)}
              className={cn(
                'w-24 h-24 rounded-xl',
                'bg-gradient-to-br shadow-lg',
                gradient,
                'flex flex-col items-center justify-center gap-2',
                'border-2 border-white/20',
                'transition-shadow hover:shadow-xl'
              )}
            >
              <div className="w-10 h-10 rounded-full bg-white/20" />
              <span className="text-white font-bold text-sm">{name}</span>
            </motion.button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

export default ColorPicker;
