'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useGameStore } from '@/store';
import { getTimeRemaining } from '@/lib/game-engine/state-machine';

export function TurnTimer() {
  const { gameState } = useGameStore();
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    if (!gameState || !gameState.turnDuration) {
      setTimeRemaining(null);
      return;
    }

    const updateTimer = () => {
      const remaining = getTimeRemaining(gameState);
      setTimeRemaining(remaining);

      if (remaining !== null) {
        const totalMs = gameState.turnDuration! * 1000;
        setProgress((remaining / totalMs) * 100);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 100);

    return () => clearInterval(interval);
  }, [gameState]);

  if (timeRemaining === null || !gameState?.turnDuration) {
    return (
      <div className="flex items-center gap-2 px-4 py-2 bg-[#1a1a2e] rounded-full border border-white/10">
        <span className="text-sm text-white/70">No timer</span>
      </div>
    );
  }

  const seconds = Math.ceil(timeRemaining / 1000);
  const isWarning = seconds <= 5;
  const isCritical = seconds <= 3;

  return (
    <motion.div
      initial={{ scale: 0.9 }}
      animate={{ scale: 1 }}
      className={cn(
        'relative flex items-center justify-center w-14 h-14 rounded-full',
        'border-2 transition-colors',
        isCritical ? 'border-red-500' : isWarning ? 'border-yellow-500' : 'border-cyan-500'
      )}
    >
      <svg className="absolute inset-0 w-full h-full -rotate-90">
        <circle
          cx="50%"
          cy="50%"
          r="calc(50% - 2px)"
          fill="none"
          stroke={isCritical ? '#ef4444' : isWarning ? '#eab308' : '#06b6d4'}
          strokeWidth="3"
          strokeDasharray={`${(progress / 100) * 100} 100`}
          className="transition-all duration-100"
        />
      </svg>
      
      <span
        className={cn(
          'text-lg font-bold font-mono',
          isCritical ? 'text-red-500 animate-pulse' : isWarning ? 'text-yellow-500' : 'text-cyan-400'
        )}
      >
        {seconds}
      </span>
    </motion.div>
  );
}

export default TurnTimer;
