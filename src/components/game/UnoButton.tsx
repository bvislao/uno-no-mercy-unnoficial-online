'use client';

import { motion } from 'framer-motion';
import { Button } from '@/components/ui/Button';

interface UnoButtonProps {
  onClick: () => void;
  className?: string;
}

export function UnoButton({ onClick, className }: UnoButtonProps) {
  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      className={className}
    >
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onClick}
        className="
          relative px-8 py-4 rounded-xl
          bg-gradient-to-r from-green-500 to-emerald-500
          text-white font-bold text-xl
          shadow-lg shadow-green-500/50
          border-2 border-green-400
          overflow-hidden
        "
      >
        <motion.div
          animate={{
            opacity: [0.5, 1, 0.5],
            scale: [1, 1.1, 1],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute inset-0 bg-gradient-to-r from-green-400/20 to-emerald-400/20"
        />
        
        <span className="relative z-10">UNO!</span>
        
        <motion.div
          animate={{
            boxShadow: [
              '0 0 20px rgba(34, 197, 94, 0.5)',
              '0 0 40px rgba(34, 197, 94, 0.8)',
              '0 0 20px rgba(34, 197, 94, 0.5)',
            ],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
          }}
          className="absolute inset-0 rounded-xl pointer-events-none"
        />
      </motion.button>
    </motion.div>
  );
}

export default UnoButton;
