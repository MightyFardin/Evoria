import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { track } from '@vercel/analytics';
import { MessageCircle, Minus, Plus, Send, Trash2, X } from 'lucide-react';
import { formatMoney } from '../data/products';
import { getOptimizedImageUrl } from '../lib/cloudinary';
import {
  buildMessengerUrl,
  buildWhatsAppUrl,
  copyTextReliable,
  formatBagOrderMessage,
} from '../lib/settings';

const CUSTOMER_STORAGE_KEY = 'evoria_customer_v1';

export default function CartDrawer({
  open,
  items,
  currency,
  settings,
  onClose,
  onUpdateQty,
  onRemove,
  onClear,
}) {
  const [area, setArea] = useState('dhaka');
  const [msgrHint, setMsgrHint] = useState(false);
  const [customer, setCustomer] = useState(() => {
    try {
      const raw = localStorage.getItem(CUSTOMER_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return {
        name: parsed?.name || '',
        phone: parsed?.phone || '',
        address: parsed?.address || '',
      };
    } catch {
      return { name: '', phone: '', address: '' };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(customer));
    } catch {
      // ignore storage errors
    }
  }, [customer]);

  useEffect(() => {
    if (!open) return;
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
  }, [open, onClose]);

  if (!open) return null;

  const usdRate = Number(settings?.usdRate) > 0 ? Number(settings.usdRate) : 120;
  const formatAmount = (bdt) =>
    formatMoney(bdt, currency, currency === 'USD' ? bdt / usdRate : null);

  const subtotalBDT = items.reduce(
    (sum, item) => sum + (Number(item.priceBDT) || 0) * item.qty,
    0
  );
  const deliveryBDT =
    items.length === 0
      ? 0
      : area === 'outside'
      ? Number(settings?.deliveryOutside) || 0
      : Number(settings?.deliveryDhaka) || 0;
  const totalBDT = subtotalBDT + deliveryBDT;

  const orderMsg = formatBagOrderMessage(settings, items, {
    area,
    deliveryBDT,
    subtotalBDT,
    totalBDT,
    formatAmount,
    customer,
  });

  const waHref = buildWhatsAppUrl(settings, orderMsg);
  const msgrHref = buildMessengerUrl(settings, orderMsg, `bag_${items.length}`);

  const handleMessengerOrder = async (e) => {
    e.preventDefault();
    await copyTextReliable(orderMsg);
    try {
      track('bag_order_messenger', { items: items.length, totalBDT });
    } catch {
      // no-op
    }
    setMsgrHint(true);
    window.open(msgrHref, '_blank', 'noopener,noreferrer');
    setTimeout(() => setMsgrHint(false), 5000);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 no-print"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Order bag"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md h-full bg-[#fcfbf9] dark:bg-[#111111] border-l border-[#e5e0d8] dark:border-neutral-800 flex flex-col shadow-2xl"
      >
        {/* Top bar */}
        <div className="px-5 h-14 border-b border-[#e5e0d8] dark:border-neutral-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-neutral-900 dark:text-white">
              Your Bag
            </h2>
            <span className="text-xs text-neutral-500">
              ({items.reduce((sum, i) => sum + i.qty, 0)})
            </span>
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white underline underline-offset-4"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close bag"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Your bag is empty
              </p>
              <p className="text-xs text-neutral-500 mt-1">
                Tap any product or combo to add it here and send one order.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#e5e0d8] dark:divide-neutral-800">
              {items.map((item) => (
                <div key={item.key} className="py-3.5 flex gap-3">
                  <div className="w-16 h-20 rounded-lg overflow-hidden bg-[#efece6] dark:bg-[#1a1a1a] shrink-0">
                    {item.image && (
                      <img
                        src={getOptimizedImageUrl(item.image, {
                          width: 240,
                          fit: settings?.imageFit,
                        })}
                        alt={item.name}
                        className={`w-full h-full ${
                          settings?.imageFit === 'contain'
                            ? 'object-contain p-1'
                            : 'object-cover'
                        }`}
                      />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100 leading-snug line-clamp-2">
                        {item.name}
                      </p>
                      <button
                        type="button"
                        onClick={() => onRemove(item.key)}
                        aria-label={`Remove ${item.name}`}
                        className="text-neutral-400 hover:text-red-500 shrink-0 p-0.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="text-xs text-neutral-500 mt-0.5">
                      {item.isCombo ? 'Combo' : item.volume || item.brand}
                    </p>

                    <div className="mt-auto pt-2 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#e5e0d8] dark:border-neutral-800 rounded-lg">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.key, item.qty - 1)}
                          aria-label="Decrease quantity"
                          className="w-7 h-7 flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:bg-[#efece6] dark:hover:bg-neutral-800 rounded-l-lg"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-semibold tabular-nums">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.key, item.qty + 1)}
                          aria-label="Increase quantity"
                          className="w-7 h-7 flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:bg-[#efece6] dark:hover:bg-neutral-800 rounded-r-lg"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="text-sm font-bold text-neutral-900 dark:text-white tabular-nums">
                        {formatAmount((Number(item.priceBDT) || 0) * item.qty)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {items.length > 0 && (
            <div className="mt-4 pt-4 border-t border-[#e5e0d8] dark:border-neutral-800 space-y-2">
              <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                Delivery details (optional)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={customer.name}
                  onChange={(e) =>
                    setCustomer((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Your name"
                  className="input-field py-2 text-xs"
                />
                <input
                  type="tel"
                  value={customer.phone}
                  onChange={(e) =>
                    setCustomer((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  placeholder="Phone number"
                  className="input-field py-2 text-xs"
                />
              </div>
              <input
                type="text"
                value={customer.address}
                onChange={(e) =>
                  setCustomer((prev) => ({ ...prev, address: e.target.value }))
                }
                placeholder="Full address (area, house, road)"
                className="input-field py-2 text-xs"
              />
            </div>
          )}
        </div>

        {/* Summary & Order */}
        {items.length > 0 && (
          <div className="px-5 py-4 border-t border-[#e5e0d8] dark:border-neutral-800 space-y-3 bg-[#f7f5f2] dark:bg-[#0e0e0e]">
            {/* Delivery area */}
            <div>
              <p className="text-[11px] text-neutral-500 mb-1.5">Delivery</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setArea('dhaka')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs border transition-colors ${
                    area === 'dhaka'
                      ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-900 dark:border-white font-semibold'
                      : 'border-[#e5e0d8] dark:border-neutral-800 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  Inside Dhaka ({formatAmount(settings?.deliveryDhaka || 0)})
                </button>
                <button
                  type="button"
                  onClick={() => setArea('outside')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs border transition-colors ${
                    area === 'outside'
                      ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-900 dark:border-white font-semibold'
                      : 'border-[#e5e0d8] dark:border-neutral-800 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  Outside ({formatAmount(settings?.deliveryOutside || 0)})
                </button>
              </div>
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-neutral-500">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatAmount(subtotalBDT)}</span>
              </div>
              <div className="flex justify-between text-neutral-500">
                <span>Delivery</span>
                <span className="tabular-nums">{formatAmount(deliveryBDT)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-neutral-900 dark:text-white pt-1.5 border-t border-[#e5e0d8] dark:border-neutral-800">
                <span>Total</span>
                <span className="tabular-nums">{formatAmount(totalBDT)}</span>
              </div>
            </div>

            <div className="pt-1.5 space-y-2">
              <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                Order now via
              </p>
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    try {
                      track('bag_order_whatsapp', { items: items.length, totalBDT });
                    } catch {
                      // no-op
                    }
                  }}
                  className="btn-primary py-2.5 px-3 text-xs sm:text-sm"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>WhatsApp</span>
                </a>

                <a
                  href={msgrHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleMessengerOrder}
                  className="btn-secondary py-2.5 px-3 text-xs sm:text-sm"
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span>Messenger</span>
                </a>
              </div>
            </div>

            {msgrHint && (
              <p className="text-[11px] leading-snug text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-lg px-3 py-2">
                Full order copied. Just <strong>Paste</strong> in Messenger and hit Send.
              </p>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
