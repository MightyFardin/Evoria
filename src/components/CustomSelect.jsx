import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export default function CustomSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Select',
  ariaLabel,
  variant = 'field', // 'field' | 'ghost'
  align = 'left', // 'left' | 'right'
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (!rootRef.current?.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const normalized = options.map((opt) =>
    typeof opt === 'object' ? opt : { value: opt, label: String(opt) }
  );
  const selected = normalized.find((o) => String(o.value) === String(value));

  const triggerClass =
    variant === 'ghost'
      ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-[#efece6] dark:hover:bg-neutral-800/70 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400'
      : 'w-full inline-flex items-center justify-between gap-2 bg-[#fcfbf9] dark:bg-[#141414] border border-[#e5e0d8] dark:border-neutral-800 hover:border-[#bfb6a8] dark:hover:border-neutral-600 rounded-lg px-3.5 py-2 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus-visible:border-neutral-500 transition-colors';

  return (
    <div ref={rootRef} className={`relative ${variant === 'ghost' ? 'inline-block' : 'w-full'} ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={triggerClass}
      >
        <span
          className={`truncate ${
            selected ? '' : 'text-neutral-400'
          }`}
        >
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 text-neutral-400 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={`animate-modal-pop absolute z-50 mt-1.5 ${
            variant === 'ghost' ? 'min-w-[175px]' : 'w-full min-w-[160px]'
          } ${
            align === 'right' ? 'right-0' : 'left-0'
          } max-h-60 overflow-y-auto rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#161616] shadow-lg shadow-black/10 dark:shadow-black/50 p-1`}
        >
          {normalized.length === 0 ? (
            <div className="px-3 py-2 text-xs text-neutral-400">No options</div>
          ) : (
            normalized.map((opt) => {
              const active = String(opt.value) === String(value);
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs sm:text-sm transition-colors ${
                    active
                      ? 'bg-[#efece6] dark:bg-neutral-800 font-semibold text-neutral-900 dark:text-white'
                      : 'text-neutral-600 dark:text-neutral-300 hover:bg-[#efece6]/70 dark:hover:bg-neutral-800/60 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {active && (
                    <Check className="w-3.5 h-3.5 shrink-0 text-neutral-900 dark:text-white" />
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
