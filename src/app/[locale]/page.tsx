'use client';

import { useState, useCallback, memo, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '@/i18n/client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useSocket } from '@/hooks/useSocket';
import { Zap, Users, Trophy, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { Locale } from '@/i18n/request';

const RuleCard = memo(function RuleCard({ 
  title, 
  description, 
  icon, 
  index 
}: { 
  title: string; 
  description: string; 
  icon: React.ReactNode; 
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 }}
      className="p-4 rounded-xl bg-[#1a1a2e]/50 border border-white/10"
    >
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-cyan-500/20 text-cyan-400">
          {icon}
        </div>
        <div>
          <h3 className="font-semibold text-white">{title}</h3>
          <p className="text-sm text-white/50 mt-1">{description}</p>
        </div>
      </div>
    </motion.div>
  );
});

export default function HomePage() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useParams();
  const locale = (params.locale as Locale) || 'en';
  
  const [roomCode, setRoomCode] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [showRules, setShowRules] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { isConnected, createRoom } = useSocket({
    onRoomCreated: (data) => {
      localStorage.setItem('uno_playerId', data.playerId);
      localStorage.setItem('uno_playerName', playerName);
      router.push(`/${locale}/room/${data.roomCode}`);
    },
    onError: (err) => {
      setError(err.message);
    },
  });

  const handleCreateRoom = useCallback(() => {
    if (!playerName.trim()) return;
    setError(null);
    
    if (!isConnected) {
      setError(t('errors', 'connecting'));
      return;
    }
    
    createRoom(playerName);
  }, [playerName, isConnected, createRoom, t]);

  const handleJoinRoom = useCallback(() => {
    if (!playerName.trim() || !roomCode.trim()) return;
    localStorage.setItem('uno_playerName', playerName);
    router.push(`/${locale}/room/${roomCode.toUpperCase()}`);
  }, [playerName, roomCode, router, locale]);

  const rules = useMemo(() => [
    { key: 'stackablePenalties', icon: <Zap className="w-5 h-5" /> },
    { key: 'chainableEffects', icon: <Users className="w-5 h-5" /> },
    { key: 'strictUnoRule', icon: <AlertTriangle className="w-5 h-5" /> },
    { key: 'sevenZeroRule', icon: <Trophy className="w-5 h-5" /> },
  ], []);

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0f] via-[#1a1a2e] to-[#0a0a0f]" />
      
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-20 left-10 w-64 h-64 bg-cyan-500 rounded-full blur-[100px]" />
        <div className="absolute bottom-40 right-20 w-96 h-96 bg-purple-500 rounded-full blur-[120px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-500 rounded-full blur-[150px]" />
      </div>

      <div className="absolute inset-0">
        <svg className="w-full h-full opacity-5" viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs>
            <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="currentColor" strokeWidth="0.3" />
            </pattern>
          </defs>
          <rect width="100" height="100" fill="url(#grid)" />
        </svg>
      </div>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <motion.div
            animate={{ rotate: [0, 5, -5, 0] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
            className="inline-block mb-6"
          >
            <h1 className="font-display text-6xl md:text-8xl font-black tracking-wider bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 bg-clip-text text-transparent drop-shadow-lg">
              {t('landing', 'title')}
            </h1>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3, duration: 0.5 }}
          >
            <h2 className="font-display text-3xl md:text-5xl font-bold text-red-500 tracking-wider animate-pulse-glow">
              {t('landing', 'subtitle')}
            </h2>
          </motion.div>
          <p className="mt-6 text-lg text-white/60 max-w-md mx-auto">
            {t('landing', 'description')}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="w-full max-w-md space-y-6"
        >
          <div className="p-6 rounded-2xl bg-gradient-to-br from-[#1a1a2e]/80 to-[#16213e]/80 backdrop-blur-xl border border-white/10 shadow-2xl">
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-2 mb-2">
                <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
                <span className="text-sm text-white/50">
                  {isConnected ? t('connection', 'connected') : t('connection', 'connecting')}
                </span>
              </div>
              
              {error && (
                <div className="p-3 rounded-lg bg-red-500/20 border border-red-500/50 text-red-400 text-sm text-center">
                  {error}
                </div>
              )}
              
              <Input
                placeholder={t('landing', 'enterName')}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                className="text-center"
              />

              <button
                onClick={handleCreateRoom}
                disabled={!playerName.trim()}
                className="w-full px-6 py-3 text-lg font-semibold rounded-lg bg-gradient-to-r from-cyan-500 to-blue-500 text-white hover:from-cyan-400 hover:to-blue-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 active:scale-95 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 focus:ring-offset-[#0a0a0f]"
              >
                {t('landing', 'createRoom')}
              </button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-white/10" />
                </div>
                <div className="relative flex justify-center">
                  <span className="px-4 bg-[#1a1a2e] text-sm text-white/40">{t('landing', 'or')}</span>
                </div>
              </div>

              <div className="flex gap-2">
                <Input
                  placeholder={t('landing', 'roomCode')}
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  variant="code"
                  className="flex-1"
                  maxLength={6}
                />
                <button
                  onClick={handleJoinRoom}
                  disabled={!playerName.trim() || roomCode.length !== 6}
                  className="px-6 py-2.5 text-lg font-semibold rounded-lg border-2 border-cyan-500 text-cyan-400 hover:bg-cyan-500/10 hover:border-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 active:scale-95 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {t('landing', 'join')}
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-hidden">
            <button
              onClick={() => setShowRules(!showRules)}
              className="w-full p-4 rounded-xl bg-[#1a1a2e]/50 border border-white/10 flex items-center justify-between text-white/70 hover:text-white transition-colors"
            >
              <span className="font-medium">{t('landing', 'noMercyRules')}</span>
              {showRules ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </button>

            <AnimatePresence>
              {showRules && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="mt-2 space-y-3"
                >
                  {rules.map((rule, index) => (
                    <RuleCard
                      key={rule.key}
                      title={t('rules', `${rule.key}.title`)}
                      description={t('rules', `${rule.key}.description`)}
                      icon={rule.icon}
                      index={index}
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="mt-12 flex items-center gap-6 text-white/30 text-sm"
        >
          <span>{t('landing', 'players')}</span>
          <span className="w-1 h-1 rounded-full bg-white/30" />
          <span>{t('landing', 'realtime')}</span>
          <span className="w-1 h-1 rounded-full bg-white/30" />
          <span>{t('landing', 'noAccount')}</span>
        </motion.div>
      </main>

      <footer className="relative z-10 p-4 text-center text-white/30 text-sm">
        <p>Built with Next.js, Socket.io, and a whole lot of mercy-free card games.</p>
      </footer>
    </div>
  );
}
