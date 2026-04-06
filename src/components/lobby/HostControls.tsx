'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Player, RoomSettings } from '@/types';
import { Play, Trash2, Settings } from 'lucide-react';

interface HostControlsProps {
  players: Player[];
  settings: RoomSettings;
  onStartGame: () => void;
  onKickPlayer: (playerId: string) => void;
  onLeaveRoom: () => void;
  className?: string;
}

export function HostControls({
  players,
  settings,
  onStartGame,
  onKickPlayer,
  onLeaveRoom,
  className,
}: HostControlsProps) {
  const connectedPlayers = players.filter((p) => p.isConnected);
  const canStart = connectedPlayers.length >= 2;
  const allReady = connectedPlayers.every((p) => p.isReady) || connectedPlayers.length <= 2;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('space-y-4', className)}
    >
      <div className="p-4 rounded-xl bg-[#1a1a2e]/50 border border-white/10">
        <h4 className="text-sm font-medium text-white/70 mb-3">Game Settings</h4>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-white/50">Max Players</span>
            <span className="text-white">{settings.maxPlayers}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-white/50">Turn Timer</span>
            <span className="text-white">
              {settings.turnTimer ? `${settings.turnTimer}s` : 'None'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-white/50">No Mercy Rules</span>
            <span className={settings.noMercyRules ? 'text-green-400' : 'text-red-400'}>
              {settings.noMercyRules ? 'On' : 'Off'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-white/50">7-0 Rule</span>
            <span className={settings.sevenZeroRule ? 'text-green-400' : 'text-red-400'}>
              {settings.sevenZeroRule ? 'On' : 'Off'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex gap-3">
        <Button
          variant="primary"
          size="lg"
          className="flex-1"
          leftIcon={<Play className="w-5 h-5" />}
          onClick={onStartGame}
          disabled={!canStart || !allReady}
        >
          Start Game
        </Button>
      </div>

      {(!canStart || !allReady) && (
        <p className="text-sm text-center text-white/50">
          {!canStart
            ? `Need at least 2 players (${connectedPlayers.length} connected)`
            : 'All players must be ready'}
        </p>
      )}

      <div className="pt-4 border-t border-white/10">
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<Trash2 className="w-4 h-4" />}
          onClick={onLeaveRoom}
          className="text-red-400 hover:text-red-300"
        >
          Delete Room
        </Button>
      </div>
    </motion.div>
  );
}

export default HostControls;
