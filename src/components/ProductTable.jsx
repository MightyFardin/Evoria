import React from 'react';
import { formatMoney, formatPrice, getDiscountPercent } from '../data/products';
import { getOptimizedImageUrl } from '../lib/cloudinary';

export default function ProductTable({
  products,
  currency,
  imageFit = 'cover',
  onSelect,
}) {
  const isContain = imageFit === 'contain';

  return (
    <div className="border-t border-[#e5e0d8] dark:border-neutral-800">
      {products.map((product) => {
        const discount = getDiscountPercent(product);
        const isOut = product.status === 'Out of Stock';
        const imgSrc = getOptimizedImageUrl(product.image, {
          width: 160,
          fit: imageFit,
        });

        return (
          <button
            key={product.id}
            type="button"
            onClick={() => onSelect(product)}
            className="w-full text-left py-3 sm:py-3.5 border-b border-[#e5e0d8]/85 dark:border-neutral-800/80 flex items-center justify-between gap-3 sm:gap-4 hover:bg-[#efece6]/60 dark:hover:bg-[#141414] px-2 -mx-2 rounded-md transition-colors group focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500"
          >
            <div className="flex items-center gap-3 min-w-0">
              {imgSrc ? (
                <div className="w-10 h-11 sm:w-11 sm:h-12 rounded bg-[#efece6] dark:bg-[#1a1a1a] shrink-0 overflow-hidden">
                  <img
                    src={imgSrc}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className={`w-full h-full ${
                      isContain ? 'object-contain p-0.5' : 'object-cover object-center'
                    }`}
                  />
                </div>
              ) : (
                <div className="w-10 h-11 sm:w-11 sm:h-12 rounded bg-[#efece6] dark:bg-[#1a1a1a] shrink-0" />
              )}

              <div className="min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate group-hover:underline underline-offset-4">
                    {product.name}
                  </span>
                  {discount > 0 ? (
                    <span className="px-1.5 py-0.5 rounded bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 text-[10px] font-semibold shrink-0">
                      -{discount}%
                    </span>
                  ) : product.isNew ? (
                    <span className="px-1.5 py-0.5 rounded bg-[#efece6] text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200 text-[10px] font-semibold shrink-0">
                      New
                    </span>
                  ) : null}
                </div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
                  {product.brand} · {product.volume}
                  {Array.isArray(product.variants) && product.variants.length > 1
                    ? ` (${product.variants.length} sizes)`
                    : ''}
                  {isOut ? ' · Sold out' : ''}
                </p>
              </div>
            </div>

            <div className="text-right shrink-0 flex items-baseline gap-2 whitespace-nowrap">
              {discount > 0 && (
                <span className="hidden sm:inline text-xs text-neutral-400 line-through tabular-nums">
                  {formatMoney(product.comparePriceBDT, currency)}
                </span>
              )}
              <span className="text-sm font-bold text-neutral-900 dark:text-white tabular-nums">
                {formatPrice(product, currency)}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
