import React, { useEffect, useRef, useState } from 'react';
import { Heart, Moon, Search, ShoppingBag, Sun, X } from 'lucide-react';

export default function Header({
  settings,
  darkMode,
  onToggleTheme,
  currency,
  onToggleCurrency,
  search,
  onSearchChange,
  hasCombos,
  hasOffers,
  savedCount = 0,
  onOpenSaved,
  bagCount = 0,
  onOpenBag,
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (searchOpen) {
      inputRef.current?.focus();
    }
  }, [searchOpen]);

  return (
    <header className="sticky top-0 z-40 bg-[#f7f5f2]/95 dark:bg-[#0c0c0c]/95 backdrop-blur-sm border-b border-[#e5e0d8]/90 dark:border-neutral-800/80 no-print">
      {/* Optional Announcement Bar */}
      {settings.announcementEnabled && settings.announcementText && (
        <div className="bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 text-[11px] font-medium text-center px-4 py-1.5">
          {settings.announcementText}
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Left: Brand wordmark + nav */}
        <div className="flex items-center gap-6 sm:gap-8 min-w-0">
          <a
            href="#top"
            className="text-2xl sm:text-[26px] font-black tracking-tight text-neutral-900 dark:text-white shrink-0 leading-none"
          >
            {settings.siteName || 'Evoria'}
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm text-neutral-500 dark:text-neutral-400">
            {hasCombos && settings.showNavCombos && (
              <a
                href="#combos"
                className="hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                {settings.combosHeading || 'Combos'}
              </a>
            )}
            {hasOffers && settings.showNavOffers && (
              <a
                href="#offers"
                className="hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                Offers
              </a>
            )}
            <a
              href="#products"
              className="hover:text-neutral-900 dark:hover:text-white transition-colors"
            >
              Products
            </a>
          </nav>
        </div>

        {/* Right: Minimal controls */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {searchOpen && (
            <div className="hidden sm:flex items-center border border-[#d6cfc4] dark:border-neutral-700 rounded-lg bg-[#fcfbf9] dark:bg-[#141414] px-2.5 h-8 w-52 lg:w-64">
              <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0 mr-2" />
              <input
                ref={inputRef}
                type="text"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search products..."
                className="w-full bg-transparent text-xs text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
              />
              <button
                type="button"
                aria-label="Close search"
                onClick={() => {
                  onSearchChange('');
                  setSearchOpen(false);
                }}
                className="text-neutral-400 hover:text-neutral-900 dark:hover:text-white ml-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {!searchOpen && (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search products"
              className="h-9 w-9 rounded-lg flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:bg-[#efece6] dark:hover:bg-neutral-800/70 transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>
          )}

          {searchOpen && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                setSearchOpen(false);
              }}
              aria-label="Close search"
              className="sm:hidden h-9 w-9 rounded-lg flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:bg-[#efece6] dark:hover:bg-neutral-800/70 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {settings.showCurrencyToggle && (
            <button
              type="button"
              onClick={onToggleCurrency}
              aria-label="Switch currency"
              className="h-9 px-2 rounded-lg text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-[#efece6] dark:hover:bg-neutral-800/70 transition-colors tabular-nums"
            >
              {currency === 'BDT' ? '৳' : '$'}
              <span className="hidden sm:inline ml-1">{currency}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={darkMode ? 'Light mode' : 'Dark mode'}
            className="h-9 w-9 rounded-lg flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:bg-[#efece6] dark:hover:bg-neutral-800/70 transition-colors"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {onOpenSaved && (
            <button
              type="button"
              onClick={onOpenSaved}
              aria-label={`Saved items (${savedCount})`}
              title="Saved items"
              className="relative h-9 w-9 rounded-lg flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:bg-[#efece6] dark:hover:bg-neutral-800/70 transition-colors"
            >
              <Heart className="w-4 h-4" />
              {savedCount > 0 && (
                <span className="absolute top-1 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 text-[10px] font-bold flex items-center justify-center leading-none tabular-nums">
                  {savedCount}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenBag}
            aria-label={`Open bag (${bagCount} items)`}
            className="relative h-9 w-9 rounded-lg flex items-center justify-center text-neutral-800 dark:text-neutral-200 hover:bg-[#efece6] dark:hover:bg-neutral-800/70 transition-colors"
          >
            <ShoppingBag className="w-4 h-4" />
            {bagCount > 0 && (
              <span className="absolute top-1 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 text-[10px] font-bold flex items-center justify-center leading-none tabular-nums">
                {bagCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile expandable search bar */}
      {searchOpen && (
        <div className="sm:hidden px-4 pb-3">
          <div className="flex items-center border border-[#d6cfc4] dark:border-neutral-700 rounded-lg bg-[#fcfbf9] dark:bg-[#141414] px-3 h-10">
            <Search className="w-4 h-4 text-neutral-400 shrink-0 mr-2" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search products..."
              autoFocus
              className="w-full bg-transparent text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => onSearchChange('')}
                className="text-neutral-400 hover:text-neutral-900 dark:hover:text-white ml-1"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
