import React, { useState } from 'react';
import { Check, Heart, Plus } from 'lucide-react';
import { formatMoney, formatPrice, getDiscountPercent } from '../data/products';
import { getOptimizedImageUrl } from '../lib/cloudinary';

export default function ProductCard({
  product,
  currency,
  imageFit = 'cover',
  isSaved = false,
  onToggleSave,
  onAddToBag,
  onSelect,
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [quickAdded, setQuickAdded] = useState(false);
  const discount = getDiscountPercent(product);
  const isOut = product.status === 'Out of Stock';
  const isSingleSize =
    !Array.isArray(product.variants) || product.variants.length <= 1;
  const showQuickAdd = !isOut && isSingleSize && Boolean(onAddToBag);
  const isContain = imageFit === 'contain';
  const imgSrc = getOptimizedImageUrl(product.image, {
    width: 640,
    fit: imageFit,
  });

  const handleQuickAdd = (e) => {
    e.stopPropagation();
    onAddToBag?.({
      key: `prod:${product.id}:${product.volume || ''}`,
      id: product.id,
      isCombo: false,
      name: product.name,
      brand: product.brand || '',
      volume: product.volume || '',
      priceBDT: Number(product.priceBDT) || 0,
      image: product.image || '',
    });
    setQuickAdded(true);
    setTimeout(() => setQuickAdded(false), 1400);
  };

  return (
    <div className="group flex flex-col w-full">
      {/* Photo — edge-to-edge fit with sibling overlay actions (no nested buttons) */}
      <div
        className={`relative aspect-[4/5] w-full rounded-lg overflow-hidden bg-[#efece6] dark:bg-[#171717] mb-2.5 sm:mb-3 ${
          isContain ? 'flex items-center justify-center' : ''
        }`}
      >
        <button
          type="button"
          onClick={() => onSelect(product)}
          aria-label={product.name}
          className="w-full h-full block cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-500"
        >
          {!imgFailed && imgSrc ? (
            <img
              src={imgSrc}
              alt={product.name}
              loading="lazy"
              decoding="async"
              onError={() => setImgFailed(true)}
              className={`w-full h-full transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
                isContain ? 'object-contain' : 'object-cover object-center'
              } ${isOut ? 'opacity-55' : ''}`}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-neutral-400">
              {product.category}
            </div>
          )}
        </button>

        {isOut ? (
          <span className="pointer-events-none absolute top-2 left-2 sm:top-2.5 sm:left-2.5 px-2 py-0.5 rounded bg-[#fcfbf9]/95 text-neutral-700 border border-[#e5e0d8] dark:bg-[#0c0c0c]/90 dark:text-neutral-200 dark:border-neutral-700 text-[10px] sm:text-[11px] font-semibold">
            Sold out
          </span>
        ) : discount > 0 ? (
          <span className="pointer-events-none absolute top-2 left-2 sm:top-2.5 sm:left-2.5 px-2 py-0.5 rounded bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 text-[10px] sm:text-[11px] font-semibold">
            -{discount}%
          </span>
        ) : product.isNew ? (
          <span className="pointer-events-none absolute top-2 left-2 sm:top-2.5 sm:left-2.5 px-2 py-0.5 rounded bg-[#fcfbf9]/95 text-neutral-900 border border-[#e5e0d8] dark:bg-[#0c0c0c]/85 dark:text-white dark:border-neutral-700 text-[10px] sm:text-[11px] font-semibold">
            New
          </span>
        ) : null}

        {onToggleSave && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(product.id);
            }}
            aria-label={isSaved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
            className={`absolute top-2 right-2 sm:top-2.5 sm:right-2.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center border backdrop-blur-xs transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500 ${
              isSaved
                ? 'bg-[#fcfbf9]/95 border-red-200 text-red-500 dark:bg-[#0c0c0c]/85 dark:border-red-900/70 opacity-100'
                : 'bg-[#fcfbf9]/85 border-[#e5e0d8]/80 text-neutral-600 hover:text-neutral-900 dark:bg-[#0c0c0c]/70 dark:border-neutral-700/80 dark:text-neutral-300 dark:hover:text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        )}

        {showQuickAdd && (
          <button
            type="button"
            onClick={handleQuickAdd}
            aria-label={`Quick add ${product.name} to bag`}
            title="Add to Bag"
            className={`absolute bottom-2 right-2 sm:bottom-2.5 sm:right-2.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shadow-sm border transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500 ${
              quickAdded
                ? 'bg-emerald-600 border-emerald-600 text-white opacity-100'
                : 'bg-neutral-900/90 border-neutral-900 text-white hover:bg-neutral-900 dark:bg-white/95 dark:border-white dark:text-neutral-900 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100'
            }`}
          >
            {quickAdded ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
          </button>
        )}
      </div>

      {/* Text */}
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="text-left flex flex-col flex-1 w-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500 rounded"
      >
        <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs text-neutral-500 dark:text-neutral-400 mb-0.5 w-full">
          <span className="truncate">{product.brand}</span>
          <span className="shrink-0 tabular-nums">
            {product.volume}
            {Array.isArray(product.variants) && product.variants.length > 1
              ? ` · ${product.variants.length} sizes`
              : ''}
          </span>
        </div>

        <h3 className="text-[13px] sm:text-sm font-medium text-neutral-900 dark:text-neutral-100 leading-snug mb-1.5 group-hover:underline underline-offset-4 decoration-neutral-400 line-clamp-2 w-full">
          {product.name}
        </h3>

        <div className="mt-auto flex items-baseline gap-1.5 sm:gap-2 flex-wrap w-full">
          <span className="text-sm font-bold text-neutral-900 dark:text-white tabular-nums">
            {formatPrice(product, currency)}
          </span>

          {discount > 0 && !isOut && (
            <span className="text-[11px] sm:text-xs text-neutral-400 line-through tabular-nums">
              {formatMoney(product.comparePriceBDT, currency)}
            </span>
          )}
        </div>
      </button>
    </div>
  );
}
