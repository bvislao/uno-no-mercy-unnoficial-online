'use client';

import { useEffect, useState, useCallback, memo, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '@/i18n/client';
import { Button } from '@/components/ui/Button';
import { useSocket } from '@/hooks/useSocket';
import { useRoomStore, useUIStore } from '@/store';
import { Copy, ArrowLeft, Check, Wifi, WifiOff } from 'lucide-react';
import { Locale } from '@/i18n/request';
import { Player } from '@/types';
import { Crown, Wifi as WifiIcon, WifiOff as WifiOffIcon } from 'lucide-react';

const ConnectionOverlay = memo(function ConnectionOverlay() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
    >
      <div className="text-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full mx-auto mb-4"
        />
        <p className="text-white/70">Reconnecting to server...</p>
      </div>
    </motion.div>
  );
});

const PlayerCard = memo(function PlayerCard({ 
  player, 
  isMe, 
  onKick, 
  isHost 
}: { 
  player: Player;
  isMe: boolean;
  onKick?: () => void;
  isHost: boolean;
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.8, x: -20 }}
      animate={{ opacity: 1, scale: 1, x: 0 }}
      exit={{ opacity: 0, scale: 0.8, x: 20 }}
      className="relative p-3 rounded-xl bg-gradient-to-br from-[#1a1a2e] to-[#16213e] border border-white/10"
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
            <span className="text-white font-medium truncate">{player.name}</span>
            {player.isHost && <Crown className="w-4 h-4 text-yellow-400 shrink-0" />}
            {isMe && <span className="text-xs text-cyan-400 shrink-0">(You)</span>}
          </div>
          
          <div className="flex items-center gap-2 mt-1">
            {player.isConnected ? (
              <WifiIcon className="w-3 h-3 text-green-400" />
            ) : (
              <WifiOffIcon className="w-3 h-3 text-red-400" />
            )}
            <span className={`text-xs ${player.isReady ? 'text-green-400' : 'text-white/40'}`}>
              {player.isReady ? '✓ Ready' : 'Not ready'}
            </span>
          </div>
        </div>
      </div>
      
      {isHost && isMe && onKick && !player.isHost && (
        <div className="absolute -top-1 -right-1">
          <button
            onClick={onKick}
            className="px-2 py-0.5 bg-red-500 text-white text-xs font-bold rounded-full hover:bg-red-600 transition-colors"
          >
            KICK
          </button>
        </div>
      )}
    </motion.div>
  );
});

export default function LobbyPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useParams();
  const locale = (params.locale as Locale) || 'en';
  const roomCode = (params.roomCode as string) || '';
  
  const [copied, setCopied] = useState(false);
  
  const { 
    room, 
    players, 
    settings, 
    myPlayerId, 
    setRoom, 
    setPlayers, 
    setMyPlayerId 
  } = useRoomStore();
  const { addToast } = useUIStore();
  
  const myPlayerIdRef = useRef(myPlayerId);
  const localeRef = useRef(locale);
  const roomCodeRef = useRef(roomCode);
  
  useEffect(() => {
    myPlayerIdRef.current = myPlayerId;
  }, [myPlayerId]);
  
  useEffect(() => {
    localeRef.current = locale;
  }, [locale]);
  
  useEffect(() => {
    roomCodeRef.current = roomCode;
  }, [roomCode]);

  const onRoomJoined = useCallback((data: { room: any; players: any[]; playerId?: string; settings: any }) => {
    setRoom(data.room);
    setPlayers(data.players);
    if (data.playerId) {
      setMyPlayerId(data.playerId);
      localStorage.setItem('uno_playerId', data.playerId);
    }
  }, [setRoom, setPlayers, setMyPlayerId]);

  const onPlayerJoined = useCallback((player: Player) => {
    const currentPlayers = useRoomStore.getState().players;
    if (!currentPlayers.find(p => p.id === player.id)) {
      setPlayers([...currentPlayers, player]);
      addToast({ type: 'info', message: `${player.name} joined the room` });
    }
  }, [setPlayers, addToast]);

  const onPlayerLeft = useCallback((data: { playerId: string; reason: string }) => {
    const currentPlayers = useRoomStore.getState().players;
    const leftPlayer = currentPlayers.find(p => p.id === data.playerId);
    if (leftPlayer) {
      setPlayers(currentPlayers.filter(p => p.id !== data.playerId));
      addToast({ type: 'info', message: `${leftPlayer.name} left the room (${data.reason})` });
    }
  }, [setPlayers, addToast]);

  const onRoomUpdated = useCallback((data: { players: any[]; settings: any }) => {
    setPlayers(data.players);
  }, [setPlayers]);

  const onGameStarted = useCallback(() => {
    router.push(`/${localeRef.current}/game`);
  }, []);

  const onError = useCallback((err: { code: string; message: string }) => {
    addToast({ type: 'error', message: err.message });
  }, [addToast]);

  const { 
    isConnected: socketConnected, 
    startGame, 
    readyUp, 
    kickPlayer, 
    joinRoom 
  } = useSocket({
    onRoomJoined,
    onPlayerJoined,
    onPlayerLeft,
    onRoomUpdated,
    onGameStarted,
    onError,
  });

  useEffect(() => {
    const storedPlayerId = localStorage.getItem('uno_playerId');
    const storedName = localStorage.getItem('uno_playerName');
    
    if (storedPlayerId && storedPlayerId !== '') {
      setMyPlayerId(storedPlayerId);
      joinRoom(roomCodeRef.current, undefined, storedPlayerId);
    } else if (storedName) {
      joinRoom(roomCodeRef.current, storedName);
    } else {
      const newName = `Player${Math.floor(Math.random() * 1000)}`;
      localStorage.setItem('uno_playerName', newName);
      joinRoom(roomCodeRef.current, newName);
    }
  }, []);

  const handleCopyCode = useCallback(() => {
    navigator.clipboard.writeText(roomCodeRef.current);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, []);

  const handleStartGame = useCallback(() => {
    if (myPlayerIdRef.current) {
      startGame(roomCodeRef.current, myPlayerIdRef.current);
    }
  }, [startGame]);

  const handleKickPlayer = useCallback((playerId: string) => {
    if (myPlayerIdRef.current) {
      kickPlayer(roomCodeRef.current, myPlayerIdRef.current, playerId);
    }
  }, [kickPlayer]);

  const handleLeaveRoom = useCallback(() => {
    localStorage.removeItem('uno_playerId');
    useRoomStore.getState().reset();
    router.push(`/${localeRef.current}`);
  }, [router]);

  const handleReadyToggle = useCallback(() => {
    const player = players.find(p => p.id === myPlayerIdRef.current);
    if (player && myPlayerIdRef.current) {
      readyUp(roomCodeRef.current, myPlayerIdRef.current, !player.isReady);
    }
  }, [readyUp, players]);

  const shareUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}/${localeRef.current}/room/${roomCodeRef.current}` 
    : '';

  const myPlayer = players.find(p => p.id === myPlayerId);
  const isPlayerHost = myPlayer?.isHost || false;
  const isPlayerReady = myPlayer?.isReady || false;

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0f] via-[#1a1a2e] to-[#0a0a0f]" />
      
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-20 left-10 w-64 h-64 bg-cyan-500 rounded-full blur-[100px]" />
        <div className="absolute bottom-40 right-20 w-96 h-96 bg-purple-500 rounded-full blur-[120px]" />
      </div>

      <header className="relative z-10 p-4 border-b border-white/10">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Button
            variant="ghost"
            leftIcon={<ArrowLeft className="w-4 h-4" />}
            onClick={handleLeaveRoom}
          >
            Leave
          </Button>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              {socketConnected ? (
                <Wifi className="w-4 h-4 text-green-400" />
              ) : (
                <WifiOff className="w-4 h-4 text-red-400" />
              )}
              <span className="text-sm text-white/50">
                {socketConnected ? t('connection', 'connected') : t('connection', 'connecting')}
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 p-4 md:p-8">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="inline-flex items-center gap-4 px-6 py-3 rounded-full bg-[#1a1a2e]/80 border border-white/10">
              <span className="text-white/50">Room Code:</span>
              <span className="font-mono text-2xl font-bold text-cyan-400 tracking-wider">
                {roomCode}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopyCode}
                leftIcon={copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              >
                {copied ? t('lobby', 'copied') : t('lobby', 'copyCode')}
              </Button>
            </div>

            <p className="mt-4 text-sm text-white/40">
              {t('lobby', 'shareCode')}{' '}
              <a href={shareUrl} className="text-cyan-400 hover:underline">
                {shareUrl}
              </a>
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2">
              <div className="space-y-3">
                <h3 className="text-lg font-semibold text-white/80">
                  {t('lobby', 'players')} ({players.length}/{settings?.maxPlayers || 6})
                </h3>
                
                <div className="grid grid-cols-2 gap-3">
                  <AnimatePresence mode="popLayout">
                    {players.map((player) => (
                      <PlayerCard
                        key={player.id}
                        player={player}
                        isMe={player.id === myPlayerId}
                        isHost={isPlayerHost}
                        onKick={isPlayerHost && player.id !== myPlayerId ? () => handleKickPlayer(player.id) : undefined}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {isPlayerHost ? (
                <div className="p-6 rounded-xl bg-[#1a1a2e]/50 border border-white/10">
                  <h4 className="text-sm font-medium text-white/70 mb-4">{t('lobby', 'settings')}</h4>
                  <div className="space-y-2 text-sm text-white/60 mb-4">
                    <p>{t('lobby', 'maxPlayers')}: {settings?.maxPlayers || 6}</p>
                    <p>{t('lobby', 'turnTimer')}: {settings?.turnTimer ? `${settings.turnTimer} ${t('lobby', 'seconds')}` : t('lobby', 'noTimer')}</p>
                  </div>
                  <Button
                    variant="primary"
                    className="w-full"
                    onClick={handleStartGame}
                    disabled={players.length < 2}
                  >
                    {t('lobby', 'startGame')}
                  </Button>
                </div>
              ) : (
                <div className="p-6 rounded-xl bg-[#1a1a2e]/50 border border-white/10">
                  <h4 className="text-sm font-medium text-white/70 mb-4">{t('lobby', 'waiting')}</h4>
                  <Button
                    variant={isPlayerReady ? 'secondary' : 'primary'}
                    className="w-full"
                    onClick={handleReadyToggle}
                  >
                    {isPlayerReady ? t('lobby', 'notReady') : t('lobby', 'ready')}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <AnimatePresence>
        {!socketConnected && <ConnectionOverlay />}
      </AnimatePresence>
    </div>
  );
}
