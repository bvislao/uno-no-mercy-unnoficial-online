'use client';

import { useEffect, useCallback, memo, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '@/i18n/client';
import { Button } from '@/components/ui/Button';
import { GameBoard } from '@/components/game';
import { useRoomStore, useGameStore, useUIStore } from '@/store';
import { useSocket } from '@/hooks/useSocket';
import { Trophy, Crown } from 'lucide-react';
import { Locale } from '@/i18n/request';

const GameOverModal = memo(function GameOverModal({ 
  winnerId, 
  rankings, 
  myPlayerId, 
  players, 
  locale,
  roomCode,
  onPlayAgain 
}: { 
  winnerId: string; 
  rankings: string[]; 
  myPlayerId: string; 
  players: any[];
  locale: string;
  roomCode: string;
  onPlayAgain: () => void;
}) {
  const { t } = useTranslation();
  
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        className="p-8 rounded-2xl bg-gradient-to-br from-[#1a1a2e] to-[#0a0a0f] border border-white/20 shadow-2xl text-center max-w-md"
      >
        <motion.div
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 2 }}
          className="mb-6"
        >
          <Trophy className="w-20 h-20 mx-auto text-yellow-400" />
        </motion.div>

        <h2 className="font-display text-3xl font-bold text-white mb-2">
          {winnerId === myPlayerId ? t('game', 'winner') : t('game', 'gameOver')}
        </h2>

        <p className="text-white/60 mb-6">
          {winnerId === myPlayerId
            ? 'Congratulations! You dominated the table!'
            : 'Better luck next time, mercy-seeker.'}
        </p>

        <div className="space-y-2 mb-6">
          <h3 className="text-sm font-medium text-white/70">Rankings</h3>
          {rankings.map((playerId, index) => {
            const player = players.find((p: any) => p.id === playerId);
            return (
              <div
                key={playerId}
                className={`flex items-center justify-between px-4 py-2 rounded-lg ${
                  index === 0 ? 'bg-yellow-500/20' : 'bg-white/5'
                }`}
              >
                <div className="flex items-center gap-2">
                  {index === 0 && <Crown className="w-4 h-4 text-yellow-400" />}
                  <span className="text-white">{player?.name || 'Unknown'}</span>
                </div>
                <span className="text-white/50">#{index + 1}</span>
              </div>
            );
          })}
        </div>

        <div className="flex gap-4">
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() => window.location.href = `/${locale}/room/${roomCode}`}
          >
            {t('game', 'returnToLobby')}
          </Button>
          <Button
            variant="primary"
            className="flex-1"
            onClick={onPlayAgain}
          >
            {t('game', 'playAgain')}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
});

export default function GamePage() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useParams();
  const locale = (params.locale as Locale) || 'en';
  
  const myPlayerIdRef = useRef<string | null>(null);
  const roomCodeRef = useRef<string | null>(null);
  
  const { players, myPlayerId } = useRoomStore();
  const { gameState, setGameState, updateGameState } = useGameStore();
  const { addToast, toasts } = useUIStore();
  
  useEffect(() => {
    myPlayerIdRef.current = myPlayerId;
  }, [myPlayerId]);

  const onGameStarted = useCallback((data: { gameState: any }) => {
    setGameState(data.gameState);
    addToast({ type: 'success', message: 'Game started!' });
  }, [setGameState, addToast]);

  const onStateUpdated = useCallback((data: { gameState: any; event: string }) => {
    if (data.gameState) {
      updateGameState(data.gameState);
    }
    
    switch (data.event) {
      case 'card_played':
        addToast({ type: 'info', message: 'Card played!' });
        break;
      case 'cards_drawn':
        addToast({ type: 'warning', message: 'Cards drawn!' });
        break;
      case 'uno_called':
        addToast({ type: 'info', message: 'UNO called!' });
        break;
      case 'uno_failed':
        addToast({ type: 'error', message: 'UNO failed! +4 cards penalty' });
        break;
    }
  }, [updateGameState, addToast]);

  const onGameOver = useCallback((data: { winnerId: string; rankings: any[]; finalState: any }) => {
    setGameState(data.finalState);
  }, [setGameState]);

  const onError = useCallback((data: { code: string; message: string }) => {
    addToast({ type: 'error', message: data.message });
  }, [addToast]);

  const onPlayerLeft = useCallback((data: { playerId: string; reason: string }) => {
    const currentPlayers = useRoomStore.getState().players;
    const player = currentPlayers.find((p: any) => p.id === data.playerId);
    if (player) {
      addToast({ type: 'warning', message: `${player.name} left the game` });
    }
  }, [addToast]);

  const roomCode = useRoomStore((state) => state.room?.code || null);
  
  useEffect(() => {
    roomCodeRef.current = roomCode;
  }, [roomCode]);

  const { playCard, drawCard, declareUno } = useSocket({
    onGameStarted,
    onStateUpdated,
    onGameOver,
    onError,
    onPlayerLeft,
  });

  const handlePlayCard = useCallback((cardId: string, chosenColor?: string) => {
    if (myPlayerIdRef.current && roomCodeRef.current) {
      playCard(roomCodeRef.current, myPlayerIdRef.current, cardId, chosenColor as any);
    }
  }, [playCard]);

  const handleDrawCard = useCallback(() => {
    if (myPlayerIdRef.current && roomCodeRef.current) {
      drawCard(roomCodeRef.current, myPlayerIdRef.current);
    }
  }, [drawCard]);

  const handleDeclareUno = useCallback(() => {
    if (myPlayerIdRef.current && roomCodeRef.current) {
      declareUno(roomCodeRef.current, myPlayerIdRef.current);
    }
  }, [declareUno]);

  const handleLeaveGame = useCallback(() => {
    useGameStore.getState().reset();
    router.push(`/${locale}`);
  }, [router, locale]);

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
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

      <GameBoard
        onPlayCard={handlePlayCard}
        onDrawCard={handleDrawCard}
        onDeclareUno={handleDeclareUno}
        onSelectColor={(color) => {
          const selectedCard = useUIStore.getState().selectedCardId;
          if (selectedCard) {
            handlePlayCard(selectedCard, color);
          }
        }}
      />

      <AnimatePresence>
        {gameState?.status === 'FINISHED' && gameState.winner && (
          <GameOverModal
            winnerId={gameState.winner}
            rankings={gameState.rankings || []}
            myPlayerId={myPlayerId || ''}
            players={players}
            locale={locale}
            roomCode={roomCode || ''}
            onPlayAgain={handleLeaveGame}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -50, x: '-50%' }}
            className={`fixed top-4 left-1/2 z-50 px-4 py-2 rounded-lg shadow-lg ${
              toast.type === 'success' ? 'bg-green-500' :
              toast.type === 'error' ? 'bg-red-500' :
              toast.type === 'warning' ? 'bg-yellow-500' :
              'bg-cyan-500'
            }`}
          >
            <p className="text-white font-medium">{toast.message}</p>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
