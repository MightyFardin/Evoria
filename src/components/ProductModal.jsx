import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { track } from '@vercel/analytics';
import { Check, MessageCircle, Send, ShoppingBag, X } from 'lucide-react';
import { formatMoney, getDiscountPercent } from '../data/products';
import { getOptimizedImageUrl } from '../lib/cloudinary';
import {
  buildMessengerUrl,
  buildWhatsAppUrl,
  copyTextReliable,
  formatOrderMessage,
} from '../lib/settings';

export default function ProductModal({
  product,
  currency,
  settings,
  onAddToBag,
  onClose,
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);
  const [msgrHint, setMsgrHint] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    setSelectedIdx(0);
    setImgFailed(false);
    setMsgrHint(false);
    setAdded(false);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [product, onClose]);

  if (!product) return null;

  const isCombo = Boolean(product.isCombo);
  const usdRate = Number(settings?.usdRate) > 0 ? Number(settings.usdRate) : 120;
  const isContain = settings?.imageFit === 'contain';
  const imgSrc = getOptimizedImageUrl(product.image, {
    width: 1000,
    fit: settings?.imageFit || 'cover',
  });

  const rawVariants =
    !isCombo && Array.isArray(product.variants) && product.variants.length
      ? product.variants
      : [
          {
            volume: product.volume || '',
            priceBDT: Number(product.priceBDT) || 0,
            priceUSD:
              product.priceUSD !== undefined && product.priceUSD !== null
                ? Number(product.priceUSD)
                : Number(((Number(product.priceBDT) || 0) / usdRate).toFixed(2)),
          },
        ];

  const safeIdx = Math.min(selectedIdx, rawVariants.length - 1);
  const activeVariant = rawVariants[safeIdx] || rawVariants[0];
  const currentPriceBDT = Number(activeVariant.priceBDT) || 0;
  const compareBDT = Number(product.comparePriceBDT) || 0;

  const showDiscount = isCombo
    ? compareBDT > currentPriceBDT
    : safeIdx === 0 && getDiscountPercent(product) > 0;

  const discountLabel = isCombo
    ? product.tag ||
      `Save ${formatMoney(compareBDT - currentPriceBDT, currency)}`
    : `-${getDiscountPercent(product)}%`;

  const statusText = isCombo
    ? product.inStock === false
      ? 'Sold out'
      : 'In Stock'
    : product.status === 'Out of Stock'
    ? 'Sold out'
    : product.status || 'In Stock';

  const isOut = statusText === 'Sold out';

  const priceDisplay = formatMoney(
    currentPriceBDT,
    currency,
    activeVariant.priceUSD
  );

  const originalPriceDisplay = showDiscount
    ? formatMoney(compareBDT, currency)
    : '';

  const orderMsg = formatOrderMessage(settings, {
    name: product.name,
    brand: product.brand || '',
    code: product.code || '',
    volume: activeVariant.volume,
    price: priceDisplay,
    originalPrice: originalPriceDisplay,
    items: isCombo ? product.items || [] : [],
    isCombo,
  });

  const refSlug = isCombo
    ? `combo_${String(product.id || '').slice(0, 16)}`
    : `${product.code || 'item'}_${(activeVariant.volume || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '')}`;

  const waHref = buildWhatsAppUrl(settings, orderMsg);
  const messengerHref = buildMessengerUrl(settings, orderMsg, refSlug);

  const handleMessengerClick = async (e) => {
    e.preventDefault();
    await copyTextReliable(orderMsg);
    try {
      track('order_messenger', { name: product.name, isCombo });
    } catch {
      // no-op
    }
    setMsgrHint(true);
    window.open(messengerHref, '_blank', 'noopener,noreferrer');
    setTimeout(() => setMsgrHint(false), 5000);
  };

  const handleAddToBag = () => {
    onAddToBag?.({
      key: `${isCombo ? 'combo' : 'prod'}:${product.id}:${activeVariant.volume || ''}`,
      id: product.id,
      isCombo,
      name: product.name,
      brand: product.brand || '',
      volume: isCombo ? '' : activeVariant.volume || '',
      priceBDT: currentPriceBDT,
      image: product.image || '',
    });
    try {
      track('add_to_bag', { name: product.name, isCombo });
    } catch {
      // no-op
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/65 no-print"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-pop relative w-full max-w-2xl max-h-[92dvh] overflow-y-auto bg-[#fcfbf9] dark:bg-[#141414] border border-[#e5e0d8] dark:border-neutral-800 rounded-xl shadow-2xl grid grid-cols-1 md:grid-cols-2"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-[#fcfbf9]/95 dark:bg-black/70 border border-[#e5e0d8] dark:border-neutral-700 flex items-center justify-center text-neutral-700 dark:text-neutral-200 hover:bg-white dark:hover:bg-black transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Photo — clean framing across all viewports */}
        <div
          className={`relative bg-[#efece6] dark:bg-[#1a1a1a] w-full aspect-[4/3] max-h-[42dvh] md:max-h-none md:aspect-auto md:min-h-[400px] overflow-hidden shrink-0 ${
            isContain ? 'flex items-center justify-center' : ''
          }`}
        >
          {!imgFailed && imgSrc ? (
            <img
              src={imgSrc}
              alt={product.name}
              onError={() => setImgFailed(true)}
              className={`w-full h-full ${
                isContain ? 'object-contain' : 'object-cover object-center'
              }`}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-sm text-neutral-400">
              {isCombo ? 'Combo' : product.category || 'Evoria'}
            </div>
          )}

          {showDiscount ? (
            <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 text-xs font-semibold">
              {discountLabel}
            </span>
          ) : !isCombo && product.isNew ? (
            <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded bg-[#fcfbf9]/95 text-neutral-900 border border-[#e5e0d8] dark:bg-[#0c0c0c]/85 dark:text-white dark:border-neutral-700 text-xs font-semibold">
              New
            </span>
          ) : null}
        </div>

        {/* Info */}
        <div className="p-5 sm:p-6 flex flex-col">
          <p className="text-xs text-neutral-500 dark:text-neutral-400 md:pr-10">
            {isCombo ? 'Combo Offer' : product.brand}
          </p>

          <h2 className="text-xl font-bold text-neutral-900 dark:text-white mt-1 md:pr-10 leading-snug">
            {product.name}
          </h2>

          <div className="flex items-baseline gap-2.5 mt-3">
            <span className="text-2xl font-bold text-neutral-900 dark:text-white tabular-nums">
              {priceDisplay}
            </span>
            {showDiscount && (
              <span className="text-sm text-neutral-400 line-through tabular-nums">
                {originalPriceDisplay}
              </span>
            )}
          </div>

          {product.description && (
            <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed mt-4">
              {product.description}
            </p>
          )}

          {isCombo && product.items?.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
                Included in this set
              </p>
              <ul className="space-y-1.5 text-sm text-neutral-600 dark:text-neutral-300">
                {product.items.map((item, idx) => (
                  <li key={idx}>· {item}</li>
                ))}
              </ul>
            </div>
          )}

          {!isCombo && product.keyActive && (
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-3">
              {product.keyActive}
            </p>
          )}

          {!isCombo && rawVariants.length > 1 && (
            <div className="mt-5">
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-2">
                Size
              </p>
              <div className="flex flex-wrap gap-2">
                {rawVariants.map((v, idx) => (
                  <button
                    key={`${v.volume}-${idx}`}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      idx === safeIdx
                        ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-900 dark:border-white'
                        : 'border-[#e5e0d8] dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:border-neutral-400'
                    }`}
                  >
                    {v.volume}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-auto pt-6 space-y-2">
            {/* Add to Bag (#3) */}
            <button
              type="button"
              disabled={isOut}
              onClick={handleAddToBag}
              className="btn-primary w-full py-2.5 text-sm"
            >
              {added ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Added to Bag</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>{isOut ? 'Sold Out' : 'Add to Bag'}</span>
                </>
              )}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  try {
                    track('order_whatsapp', { name: product.name, isCombo });
                  } catch {
                    // no-op
                  }
                }}
                className="btn-secondary py-2 px-3 text-xs sm:text-sm"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>WhatsApp</span>
              </a>

              <a
                href={messengerHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleMessengerClick}
                className="btn-secondary py-2 px-3 text-xs sm:text-sm"
              >
                <Send className="w-4 h-4 shrink-0" />
                <span>Messenger</span>
              </a>
            </div>

            {msgrHint && (
              <p className="text-[11px] leading-snug text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-lg px-3 py-2">
                Product details copied. Just <strong>Paste</strong> in Messenger and hit Send.
              </p>
            )}

            <div className="flex items-center justify-between gap-3 text-xs text-neutral-500 dark:text-neutral-400 pt-1">
              <span>
                {statusText}
                {!isCombo && rawVariants.length === 1 && activeVariant.volume
                  ? ` · ${activeVariant.volume}`
                  : ''}
              </span>
              <button
                type="button"
                onClick={onClose}
                className="underline underline-offset-4 hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
