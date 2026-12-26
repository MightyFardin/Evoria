import React, { useState } from 'react';
import { formatMoney, formatPrice, getDiscountPercent } from '../data/products';
import { getOptimizedImageUrl } from '../lib/cloudinary';

export default function ProductCard({
  product,
  currency,
  imageFit = 'cover',
  onSelect,
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const discount = getDiscountPercent(product);
  const isOut = product.status === 'Out of Stock';
  const isContain = imageFit === 'contain';
  const imgSrc = getOptimizedImageUrl(product.image, {
    width: 640,
    fit: imageFit,
  });

  return (
    <button
      type="button"
      onClick={() => onSelect(product)}
      className="text-left group cursor-pointer flex flex-col w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500 rounded-lg"
    >
      {/* Photo — edge-to-edge fit across all screens */}
      <div
        className={`relative aspect-[4/5] w-full rounded-lg overflow-hidden bg-[#efece6] dark:bg-[#171717] mb-2.5 sm:mb-3 ${
          isContain ? 'flex items-center justify-center' : ''
        }`}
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
            } ${isOut ? 'opacity-60' : ''}`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-neutral-400">
            {product.category}
          </div>
        )}

        {discount > 0 ? (
          <span className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 px-2 py-0.5 rounded bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 text-[10px] sm:text-[11px] font-semibold">
            -{discount}%
          </span>
        ) : product.isNew ? (
          <span className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 px-2 py-0.5 rounded bg-[#fcfbf9]/95 text-neutral-900 border border-[#e5e0d8] dark:bg-[#0c0c0c]/85 dark:text-white dark:border-neutral-700 text-[10px] sm:text-[11px] font-semibold">
            New
          </span>
        ) : null}
      </div>

      {/* Text */}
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

        {discount > 0 && (
          <span className="text-[11px] sm:text-xs text-neutral-400 line-through tabular-nums">
            {formatMoney(product.comparePriceBDT, currency)}
          </span>
        )}

        {isOut && (
          <span className="text-[11px] text-neutral-400 ml-auto">Sold out</span>
        )}
      </div>
    </button>
  );
}
