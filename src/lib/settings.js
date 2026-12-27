import { BANNER_IMAGE, CATEGORIES } from '../data/products';

export const DEFAULT_CATEGORIES = CATEGORIES.filter((c) => c !== 'All');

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
  imageFit: 'cover',
  categories: DEFAULT_CATEGORIES,
  brands: [],

  // Delivery (#4)
  showDeliveryStrip: true,
  deliveryDhaka: 80,
  deliveryOutside: 130,
  deliveryNote: 'Cash on Delivery · Authentic Products',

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
  const bannerImg =
    typeof raw.bannerImage === 'string' && raw.bannerImage.trim()
      ? raw.bannerImage.trim()
      : DEFAULT_SITE_SETTINGS.bannerImage;

  const rawCats = Array.isArray(raw.categories)
    ? raw.categories.map((c) => String(c || '').trim()).filter(Boolean)
    : DEFAULT_CATEGORIES;
  const uniqueCats = Array.from(
    new Map(rawCats.map((c) => [c.toLowerCase(), c])).values()
  );

  const rawBrands = Array.isArray(raw.brands)
    ? raw.brands.map((b) => String(b || '').trim()).filter(Boolean)
    : [];
  const uniqueBrands = Array.from(
    new Map(rawBrands.map((b) => [b.toLowerCase(), b])).values()
  );

  return {
    ...DEFAULT_SITE_SETTINGS,
    ...raw,
    bannerImage: bannerImg,
    categories: uniqueCats.length ? uniqueCats : DEFAULT_CATEGORIES,
    brands: uniqueBrands,
    usdRate: Number(raw.usdRate) > 0 ? Number(raw.usdRate) : DEFAULT_SITE_SETTINGS.usdRate,
    productsPerRow: Number(raw.productsPerRow) === 3 ? 3 : 4,
    imageFit: raw.imageFit === 'contain' ? 'contain' : 'cover',
    deliveryDhaka:
      raw.deliveryDhaka !== undefined && raw.deliveryDhaka !== ''
        ? Math.max(0, Number(raw.deliveryDhaka) || 0)
        : DEFAULT_SITE_SETTINGS.deliveryDhaka,
    deliveryOutside:
      raw.deliveryOutside !== undefined && raw.deliveryOutside !== ''
        ? Math.max(0, Number(raw.deliveryOutside) || 0)
        : DEFAULT_SITE_SETTINGS.deliveryOutside,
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

export function formatRestockMessage(
  settings,
  { name, brand = '', code = '', volume = '', isCombo = false }
) {
  const site = settings?.siteName || 'Evoria';
  const sizePart = !isCombo && volume ? ` (${volume})` : '';
  const itemLabel = isCombo ? `Combo: ${name}` : name;
  let message = `Hi ${site}, please let me know when "${itemLabel}"${sizePart} is back in stock.`;
  if (!isCombo && brand) message += `\nBrand: ${brand}`;
  if (!isCombo && code) message += `\nSKU: ${code}`;
  return message;
}

export function formatBagOrderMessage(
  settings,
  bagItems,
  {
    area = 'dhaka',
    deliveryBDT = 0,
    subtotalBDT = 0,
    totalBDT = 0,
    formatAmount,
    customer = null,
  }
) {
  const site = settings?.siteName || 'Evoria';
  const lines = [`Hi ${site}, I would like to place an order:`, ''];

  bagItems.forEach((item, i) => {
    const label = item.isCombo
      ? `Combo: ${item.name}`
      : `${item.name}${item.volume ? ` (${item.volume})` : ''}`;
    const lineTotal = formatAmount((Number(item.priceBDT) || 0) * item.qty);
    lines.push(`${i + 1}. ${label} × ${item.qty} — ${lineTotal}`);
  });

  lines.push('');
  lines.push(`Subtotal: ${formatAmount(subtotalBDT)}`);
  const areaLabel = area === 'outside' ? 'Outside Dhaka' : 'Inside Dhaka';
  lines.push(`Delivery (${areaLabel}): ${formatAmount(deliveryBDT)}`);
  lines.push(`Total: ${formatAmount(totalBDT)}`);

  const name = String(customer?.name || '').trim();
  const phone = String(customer?.phone || '').trim();
  const address = String(customer?.address || '').trim();
  if (name || phone || address) {
    lines.push('');
    if (name) lines.push(`Name: ${name}`);
    if (phone) lines.push(`Phone: ${phone}`);
    if (address) lines.push(`Address: ${address}`);
  }

  return lines.join('\n');
}

export async function copyTextReliable(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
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
