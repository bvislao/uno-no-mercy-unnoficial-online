'use client';

import { forwardRef, MouseEventHandler } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

export interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  onClick?: MouseEventHandler<HTMLButtonElement>;
  'aria-label'?: string;
  'aria-disabled'?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      type = 'button',
      onClick,
      ...props
    },
    ref
  ) => {
    const baseStyles = `
      relative inline-flex items-center justify-center font-semibold rounded-lg
      transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2
      focus:ring-offset-[#0a0a0f] disabled:opacity-50 disabled:cursor-not-allowed
    `;

    const variants = {
      primary: `
        bg-gradient-to-r from-cyan-500 to-blue-500 text-white
        hover:from-cyan-400 hover:to-blue-400
        focus:ring-cyan-500 shadow-lg shadow-cyan-500/25
        active:scale-95
      `,
      secondary: `
        bg-[#1a1a2e] text-white border border-white/10
        hover:bg-[#16213e] hover:border-white/20
        focus:ring-white/20
        active:scale-95
      `,
      danger: `
        bg-gradient-to-r from-red-500 to-red-600 text-white
        hover:from-red-400 hover:to-red-500
        focus:ring-red-500 shadow-lg shadow-red-500/25
        active:scale-95
      `,
      ghost: `
        text-white/70 hover:text-white hover:bg-white/5
        focus:ring-white/20
      `,
      outline: `
        border-2 border-cyan-500 text-cyan-400
        hover:bg-cyan-500/10 hover:border-cyan-400
        focus:ring-cyan-500
        active:scale-95
      `,
    };

    const sizes = {
      sm: 'px-3 py-1.5 text-sm gap-1.5',
      md: 'px-4 py-2 text-base gap-2',
      lg: 'px-6 py-3 text-lg gap-2.5',
    };

    const buttonClassName = cn(baseStyles, variants[variant], sizes[size], className);

    return (
      <motion.button
        ref={ref}
        type={type}
        whileTap={{ scale: disabled || isLoading ? 1 : 0.95 }}
        className={buttonClassName}
        disabled={disabled || isLoading}
        onClick={onClick}
        {...props}
      >
        {isLoading && (
          <Loader2 className="w-4 h-4 animate-spin" />
        )}
        {!isLoading && leftIcon && <span className="shrink-0">{leftIcon}</span>}
        {children}
        {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </motion.button>
    );
  }
);

Button.displayName = 'Button';

export { Button };
