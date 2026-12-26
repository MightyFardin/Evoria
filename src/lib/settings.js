import { BANNER_IMAGE } from '../data/products';

export const DEFAULT_SITE_SETTINGS = {
  // Header
  siteName: 'Evoria',
  announcementEnabled: false,
  announcementText: 'Free delivery inside Dhaka on orders over ৳3,000',
  showNavCombos: true,
  showNavOffers: true,
  showCurrencyToggle: true,
  defaultCurrency: 'BDT',
  usdRate: 120,
  defaultTheme: 'dark',

  // Body & Banner
  showBanner: true,
  bannerTitle: 'Evoria',
  bannerSubtitle: 'Where Beauty Meets Elegance.',
  bannerImage: BANNER_IMAGE,
  bannerCtaPrimary: 'Combo Offers',
  bannerCtaSecondary: 'All Products',
  showCombosSection: true,
  combosHeading: 'Combo Offers',
  showOffersSection: true,
  offersHeading: 'Current Offers',
  showBrandFilter: true,
  defaultView: 'grid',
  productsPerRow: 4,

  // Footer
  footerBrandText: 'Evoria',
  footerNote: 'Where Beauty Meets Elegance.',
  footerAddress: '',
  footerCopyright: '© 2026 Evoria',
  showPrintButton: true,

  // Contact & Ordering
  whatsappNumber: (import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/[^\d]/g, ''),
  messengerHandle: '',
  orderMessageTemplate:
    'Hi {site}, I would like to order "{name}"{size} — {price}.',
  phoneDisplay: '',
  email: '',
  facebookUrl: '',
  instagramUrl: '',
  tiktokUrl: '',
  youtubeUrl: '',
};

export function mergeSettings(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SITE_SETTINGS };
  return {
    ...DEFAULT_SITE_SETTINGS,
    ...raw,
    usdRate: Number(raw.usdRate) > 0 ? Number(raw.usdRate) : DEFAULT_SITE_SETTINGS.usdRate,
    productsPerRow: Number(raw.productsPerRow) === 3 ? 3 : 4,
  };
}

export function buildWhatsAppUrl(settings, message) {
  const digits = String(settings?.whatsappNumber || '').replace(/[^\d]/g, '');
  const encoded = encodeURIComponent(message);
  return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function buildMessengerUrl(settings, message = '', refPayload = '') {
  const raw = String(settings?.messengerHandle || '').trim();
  const buildUrl = (baseUrl) => {
    try {
      const url = new URL(baseUrl);
      if (refPayload) url.searchParams.set('ref', refPayload);
      return url.toString();
    } catch {
      return baseUrl;
    }
  };

  if (!raw) {
    return refPayload
      ? buildUrl('https://m.me/')
      : 'https://m.me/';
  }
  if (/^https?:\/\//i.test(raw)) {
    return buildUrl(raw);
  }
  const clean = raw.replace(/^@/, '').replace(/^m\.me\//i, '').trim();
  if (!clean) return 'https://m.me/';
  return buildUrl(`https://m.me/${encodeURIComponent(clean)}`);
}

export function formatOrderMessage(
  settings,
  { name, brand = '', code = '', volume = '', price, originalPrice = '', items = [], isCombo = false }
) {
  const template =
    settings?.orderMessageTemplate?.trim() ||
    DEFAULT_SITE_SETTINGS.orderMessageTemplate;
  const site = settings?.siteName || 'Evoria';
  const sizePart = !isCombo && volume ? ` (${volume})` : '';
  let message = template
    .replace(/\{site\}/g, site)
    .replace(/\{name\}/g, isCombo ? `Combo: ${name}` : name)
    .replace(/\{brand\}/g, brand)
    .replace(/\{code\}/g, code)
    .replace(/\{size\}/g, sizePart)
    .replace(/\{price\}/g, originalPrice ? `${price} (was ${originalPrice})` : price);

  if (isCombo && Array.isArray(items) && items.length > 0) {
    message += `\nIncluded: ${items.join(', ')}`;
  } else if (!isCombo && code) {
    message += `\nSKU: ${code}`;
  }

  return message;
}

export function downloadCatalogCSV(products, combos) {
  const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const rows = [
    ['Type', 'Code', 'Brand', 'Name', 'Category', 'Size / Items', 'Price (BDT)', 'Original Price (BDT)', 'Status', 'New'],
    ...products.map((p) => [
      'Product',
      p.code,
      p.brand,
      p.name,
      p.category,
      p.volume,
      p.priceBDT,
      p.comparePriceBDT || '',
      p.status,
      p.isNew ? 'Yes' : 'No',
    ]),
    ...combos.map((c) => [
      'Combo',
      '',
      'Evoria Combo',
      c.name,
      'Combo',
      (c.items || []).join(' + '),
      c.priceBDT,
      c.comparePriceBDT || '',
      c.inStock === false ? 'Out of Stock' : 'In Stock',
      '',
    ]),
  ];

  const csv = rows.map((r) => r.map(escape).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `evoria-price-list-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadCatalogJSON(products, combos, settings) {
  const data = JSON.stringify(
    { exportedAt: new Date().toISOString(), settings, combos, products },
    null,
    2
  );
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `evoria-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
