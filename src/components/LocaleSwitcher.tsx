'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Globe } from 'lucide-react';
import { localeNames, Locale } from '@/i18n/request';

export function LocaleSwitcher() {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentLocale = (pathname.split('/')[1] || 'en') as Locale;
  const isValidLocale = currentLocale in localeNames;
  const displayLocale = isValidLocale ? currentLocale : 'en';

  const switchLocale = (newLocale: string) => {
    const segments = pathname.split('/');
    segments[1] = newLocale;
    router.push(segments.join('/'));
    setIsOpen(false);
    window.location.reload();
  };

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 hover:bg-white/20 transition-all duration-200 text-white/80 hover:text-white"
      >
        <Globe className="w-4 h-4" />
        <span className="text-sm font-medium">{localeNames[displayLocale]}</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 py-2 w-36 rounded-lg bg-[#1a1a2e]/95 backdrop-blur-xl border border-white/20 shadow-xl overflow-hidden">
          {(Object.entries(localeNames) as [Locale, string][]).map(([code, name]) => (
            <button
              key={code}
              onClick={() => switchLocale(code)}
              className={`w-full px-4 py-2 text-left text-sm transition-colors ${
                displayLocale === code
                  ? 'bg-cyan-500/20 text-cyan-400'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
