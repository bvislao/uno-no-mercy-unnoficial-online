'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Player } from '@/types';
import { Crown, Wifi, WifiOff, Check, X } from 'lucide-react';

interface PlayerListProps {
  players: Player[];
  myPlayerId: string;
  onKickPlayer?: (playerId: string) => void;
  className?: string;
}

export function PlayerList({
  players,
  myPlayerId,
  onKickPlayer,
  className,
}: PlayerListProps) {
  return (
    <div className={cn('space-y-3', className)}>
      <h3 className="text-lg font-semibold text-white/80">Players ({players.length}/6)</h3>
      
      <div className="grid grid-cols-2 gap-3">
        <AnimatePresence mode="popLayout">
          {players.map((player, index) => (
            <motion.div
              key={player.id}
              layout
              initial={{ opacity: 0, scale: 0.8, x: -20 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.8, x: 20 }}
              transition={{ delay: index * 0.05 }}
              className={cn(
                'relative p-3 rounded-xl',
                'bg-gradient-to-br from-[#1a1a2e] to-[#16213e]',
                'border border-white/10',
                'transition-all duration-200'
              )}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                  style={{ backgroundColor: player.color }}
                >
                  {player.name.charAt(0).toUpperCase()}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-white font-medium truncate">
                      {player.name}
                    </span>
                    {player.isHost && (
                      <Crown className="w-4 h-4 text-yellow-400 shrink-0" />
                    )}
                    {player.id === myPlayerId && (
                      <span className="text-xs text-cyan-400 shrink-0">(You)</span>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2 mt-1">
                    {player.isConnected ? (
                      <Wifi className="w-3 h-3 text-green-400" />
                    ) : (
                      <WifiOff className="w-3 h-3 text-red-400" />
                    )}
                    <span className="text-xs text-white/50">
                      {player.isReady ? (
                        <span className="text-green-400 flex items-center gap-1">
                          <Check className="w-3 h-3" /> Ready
                        </span>
                      ) : (
                        <span className="text-white/40">Not ready</span>
                      )}
                    </span>
                  </div>
                </div>
              </div>
              
              {player.isHost && player.id === myPlayerId && onKickPlayer && (
                <div className="absolute -top-1 -right-1">
                  <span className="px-2 py-0.5 bg-yellow-500 text-black text-xs font-bold rounded-full">
                    HOST
                  </span>
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default PlayerList;
