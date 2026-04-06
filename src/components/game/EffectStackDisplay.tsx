'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { EffectStack } from '@/types';
import { Zap } from 'lucide-react';

interface EffectStackDisplayProps {
  effectStack: EffectStack;
  className?: string;
}

export function EffectStackDisplay({ effectStack, className }: EffectStackDisplayProps) {
  if (!effectStack.type) return null;

  const color = effectStack.type === '+2' ? '#ef4444' : '#eab308';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ scale: 0, opacity: 0, y: -20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0, opacity: 0, y: -20 }}
        className={cn(
          'relative flex items-center gap-2 px-4 py-2 rounded-full',
          'bg-gradient-to-r from-red-500/20 to-yellow-500/20',
          'border border-white/20',
          className
        )}
      >
        <motion.div
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 1, repeat: Infinity }}
        >
          <Zap className="w-5 h-5" style={{ color }} />
        </motion.div>
        
        <div className="flex flex-col">
          <span className="text-sm font-bold" style={{ color }}>
            {effectStack.type} STACK
          </span>
          <span className="text-xs text-white/70">
            {effectStack.count} cards pending
          </span>
        </div>
        
        <div
          className="absolute -right-1 -top-1 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white"
          style={{ backgroundColor: color }}
        >
          {effectStack.count}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

export default EffectStackDisplay;
