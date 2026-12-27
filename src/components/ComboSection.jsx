import React, { useState } from 'react';
import { formatMoney } from '../data/products';
import { getOptimizedImageUrl } from '../lib/cloudinary';

function ComboCard({ combo, currency, imageFit = 'cover', onSelect }) {
  const [imgFailed, setImgFailed] = useState(false);
  const hasSavings = Number(combo.comparePriceBDT) > Number(combo.priceBDT);
  const savingsBDT = hasSavings
    ? Number(combo.comparePriceBDT) - Number(combo.priceBDT)
    : 0;
  const isContain = imageFit === 'contain';
  const imgSrc = getOptimizedImageUrl(combo.image, {
    width: 900,
    fit: imageFit,
  });

  return (
    <button
      type="button"
      onClick={() => onSelect(combo)}
      className="text-left group flex flex-col rounded-xl overflow-hidden border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] hover:border-[#bfb6a8] dark:hover:border-neutral-600 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500"
    >
      <div
        className={`relative aspect-[16/10] w-full bg-[#efece6] dark:bg-[#1a1a1a] overflow-hidden ${
          isContain ? 'flex items-center justify-center' : ''
        }`}
      >
        {!imgFailed && imgSrc ? (
          <img
            src={imgSrc}
            alt={combo.name}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className={`w-full h-full transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
              isContain ? 'object-contain' : 'object-cover object-center'
            } ${combo.inStock === false ? 'opacity-55' : ''}`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-neutral-400">
            Combo
          </div>
        )}

        {combo.inStock === false ? (
          <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded bg-[#fcfbf9]/95 text-neutral-700 border border-[#e5e0d8] dark:bg-[#0c0c0c]/90 dark:text-neutral-200 dark:border-neutral-700 text-[11px] font-semibold">
            Sold out
          </span>
        ) : combo.tag || hasSavings ? (
          <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 text-[11px] font-semibold">
            {combo.tag || `Save ${formatMoney(savingsBDT, currency)}`}
          </span>
        ) : null}
      </div>

      <div className="p-4 flex flex-col flex-1 w-full">
        <h3 className="text-base font-bold text-neutral-900 dark:text-white leading-snug group-hover:underline underline-offset-4">
          {combo.name}
        </h3>

        {combo.items?.length > 0 && (
          <ul className="mt-2 space-y-1 text-xs text-neutral-500 dark:text-neutral-400">
            {combo.items.slice(0, 3).map((item, idx) => (
              <li key={idx} className="truncate">
                · {item}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto pt-3 flex items-baseline gap-2 flex-wrap">
          <span className="text-base font-bold text-neutral-900 dark:text-white tabular-nums">
            {formatMoney(combo.priceBDT, currency)}
          </span>
          {hasSavings && (
            <span className="text-xs text-neutral-400 line-through tabular-nums">
              {formatMoney(combo.comparePriceBDT, currency)}
            </span>
          )}
          {!combo.inStock && (
            <span className="text-[11px] text-neutral-400 ml-auto">
              Sold out
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

export default function ComboSection({
  combos,
  currency,
  heading = 'Combo Offers',
  imageFit = 'cover',
  onSelect,
}) {
  if (!combos?.length) return null;

  return (
    <section id="combos" className="mb-12 sm:mb-14 scroll-mt-20">
      <div className="flex items-baseline justify-between mb-4">
        <h2 className="text-lg sm:text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
          {heading}
        </h2>
        <span className="text-xs text-neutral-500 dark:text-neutral-400">
          {combos.length} sets
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {combos.map((combo) => (
          <ComboCard
            key={combo.id}
            combo={combo}
            currency={currency}
            imageFit={imageFit}
            onSelect={onSelect}
          />
        ))}
      </div>
    </section>
  );
}
