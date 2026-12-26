export const CATEGORIES = [
  'All',
  'Cleanser',
  'Toner',
  'Serum',
  'Moisturizer',
  'Sunscreen',
  'Exfoliant',
  'Eye Care',
  'Mask',
];

export const SKIN_TYPES = [
  'All Skin Types',
  'Oily',
  'Dry',
  'Combination',
  'Sensitive',
  'Acne-Prone',
];

export const CURRENCY_CONFIG = {
  BDT: { symbol: '৳', code: 'BDT', label: 'BDT' },
  USD: { symbol: '$', code: 'USD', label: 'USD' },
};

export const PRODUCTS = [
  {
    id: 'ev-01',
    code: 'CLN-001',
    brand: 'Evoria Lab',
    name: 'Pure Calm Gel Cleanser',
    category: 'Cleanser',
    volume: '150 ml',
    priceBDT: 1250,
    comparePriceBDT: 1450,
    priceUSD: 10.5,
    status: 'In Stock',
    isFeatured: true,
    keyActive: 'Centella Asiatica · B5',
    skinTypes: ['Sensitive', 'Oily', 'Combination'],
    routine: 'AM / PM',
    description:
      'Low-pH sulfate-free gel cleanser that lifts excess sebum and daily impurities without stripping the skin barrier.',
    image:
      'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=720&q=80',
    variants: [
      { volume: '150 ml', priceBDT: 1250, priceUSD: 10.5 },
      { volume: '300 ml', priceBDT: 2150, priceUSD: 18.0 },
    ],
  },
  {
    id: 'ev-02',
    code: 'CLN-002',
    brand: 'CeraVe',
    name: 'Hydrating Cream-to-Foam Cleanser',
    category: 'Cleanser',
    volume: '236 ml',
    priceBDT: 1890,
    priceUSD: 15.9,
    status: 'In Stock',
    keyActive: 'Ceramides · Hyaluronic Acid',
    skinTypes: ['Dry', 'Combination', 'Sensitive'],
    routine: 'AM / PM',
    description:
      'Gentle amino acid cream cleanser that transforms into a soft foam to remove sunscreen and light makeup cleanly.',
    image:
      'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=720&q=80',
    variants: [
      { volume: '100 ml', priceBDT: 980, priceUSD: 8.2 },
      { volume: '236 ml', priceBDT: 1890, priceUSD: 15.9 },
    ],
  },
  {
    id: 'ev-03',
    code: 'CLN-003',
    brand: 'COSRX',
    name: 'Low pH Good Morning Gel Cleanser',
    category: 'Cleanser',
    volume: '150 ml',
    priceBDT: 1150,
    priceUSD: 9.6,
    status: 'In Stock',
    keyActive: 'Tea Tree Oil · BHA 0.5%',
    skinTypes: ['Oily', 'Acne-Prone', 'Combination'],
    routine: 'AM',
    description:
      'Refreshing mildly acidic cleanser formulated to refine skin texture and keep morning shine balanced.',
    image:
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=720&q=80',
    variants: [{ volume: '150 ml', priceBDT: 1150, priceUSD: 9.6 }],
  },
  {
    id: 'ev-04',
    code: 'TNR-001',
    brand: 'Evoria Lab',
    name: 'Rice Water Barrier Toner',
    category: 'Toner',
    volume: '200 ml',
    priceBDT: 1450,
    priceUSD: 12.0,
    status: 'In Stock',
    isNew: true,
    keyActive: 'Rice Ferment · Niacinamide 2%',
    skinTypes: ['Dry', 'Combination', 'Sensitive'],
    routine: 'AM / PM',
    description:
      'Milky, fragrance-free essence toner that floods dehydrated skin with calm luminosity and preps for serums.',
    image:
      'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=720&q=80',
    variants: [
      { volume: '100 ml', priceBDT: 850, priceUSD: 7.1 },
      { volume: '200 ml', priceBDT: 1450, priceUSD: 12.0 },
    ],
  },
  {
    id: 'ev-05',
    code: 'TNR-002',
    brand: 'Anua',
    name: 'Heartleaf 77% Soothing Toner',
    category: 'Toner',
    volume: '250 ml',
    priceBDT: 2150,
    comparePriceBDT: 2490,
    priceUSD: 18.0,
    status: 'In Stock',
    keyActive: 'Houttuynia Cordata 77%',
    skinTypes: ['Sensitive', 'Acne-Prone', 'Oily'],
    routine: 'AM / PM',
    description:
      'Lightweight watery toner that visibly calms redness, balances oil-water levels, and layers effortlessly.',
    image:
      'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=720&q=80',
    variants: [
      { volume: '150 ml', priceBDT: 1490, priceUSD: 12.5 },
      { volume: '250 ml', priceBDT: 2150, priceUSD: 18.0 },
    ],
  },
  {
    id: 'ev-06',
    code: 'SRM-001',
    brand: 'Evoria Lab',
    name: 'Clarify Niacinamide 10% Serum',
    category: 'Serum',
    volume: '30 ml',
    priceBDT: 1350,
    comparePriceBDT: 1600,
    priceUSD: 11.2,
    status: 'In Stock',
    isFeatured: true,
    keyActive: 'Niacinamide 10% · Zinc PCA 1%',
    skinTypes: ['Oily', 'Acne-Prone', 'Combination'],
    routine: 'AM / PM',
    description:
      'High-clarity serum engineered to minimize the look of enlarged pores, regulate excess oil, and fade post-blemish marks.',
    image:
      'https://images.unsplash.com/photo-1620916297397-a4a5402a3c6c?auto=format&fit=crop&w=720&q=80',
    variants: [
      { volume: '30 ml', priceBDT: 1350, priceUSD: 11.2 },
      { volume: '60 ml', priceBDT: 2390, priceUSD: 19.9 },
    ],
  },
  {
    id: 'ev-07',
    code: 'SRM-002',
    brand: 'The Ordinary',
    name: 'Hyaluronic Acid 2% + B5',
    category: 'Serum',
    volume: '30 ml',
    priceBDT: 1280,
    priceUSD: 10.7,
    status: 'In Stock',
    keyActive: 'Multi-Weight HA · Pro-Vitamin B5',
    skinTypes: ['Dry', 'Combination', 'Sensitive'],
    routine: 'AM / PM',
    description:
      'Replenishing hydration serum combining five forms of hyaluronic acid to visibly plump and smooth fine dry lines.',
    image:
      'https://images.unsplash.com/photo-1617897903246-719242758050?auto=format&fit=crop&w=720&q=80',
    variants: [
      { volume: '30 ml', priceBDT: 1280, priceUSD: 10.7 },
      { volume: '60 ml', priceBDT: 2180, priceUSD: 18.2 },
    ],
  },
  {
    id: 'ev-08',
    code: 'SRM-003',
    brand: 'Evoria Lab',
    name: 'Lumina Vitamin C 15% Drops',
    category: 'Serum',
    volume: '30 ml',
    priceBDT: 1790,
    priceUSD: 15.0,
    status: 'Low Stock',
    isNew: true,
    keyActive: 'L-Ascorbic Acid 15% · Ferulic',
    skinTypes: ['Combination', 'Dry', 'Oily'],
    routine: 'AM',
    description:
      'Antioxidant brightening serum targeting dullness, uneven tone, and dark spots for a crisp glass-skin finish.',
    image:
      'https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?auto=format&fit=crop&w=720&q=80',
    variants: [{ volume: '30 ml', priceBDT: 1790, priceUSD: 15.0 }],
  },
  {
    id: 'ev-09',
    code: 'SRM-004',
    brand: 'COSRX',
    name: 'Advanced Snail 96 Mucin Essence',
    category: 'Serum',
    volume: '100 ml',
    priceBDT: 1650,
    priceUSD: 13.8,
    status: 'In Stock',
    keyActive: 'Snail Secretion Filtrate 96%',
    skinTypes: ['Dry', 'Sensitive', 'Combination'],
    routine: 'AM / PM',
    description:
      'Fast-absorbing repair essence that deeply hydrates, improves skin elasticity, and restores tired barriers.',
    image:
      'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=720&q=80',
    variants: [{ volume: '100 ml', priceBDT: 1650, priceUSD: 13.8 }],
  },
  {
    id: 'ev-10',
    code: 'SRM-005',
    brand: 'Evoria Lab',
    name: 'Midnight Retinol 0.3% Repair',
    category: 'Serum',
    volume: '30 ml',
    priceBDT: 1950,
    priceUSD: 16.3,
    status: 'In Stock',
    keyActive: 'Encapsulated Retinol · Squalane',
    skinTypes: ['Combination', 'Oily', 'Dry'],
    routine: 'PM',
    description:
      'Slow-release overnight retinol suspended in squalane to support cell renewal with minimal irritation.',
    image:
      'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=720&q=80',
    variants: [{ volume: '30 ml', priceBDT: 1950, priceUSD: 16.3 }],
  },
  {
    id: 'ev-11',
    code: 'MST-001',
    brand: 'Evoria Lab',
    name: 'Cloud Barrier Gel Cream',
    category: 'Moisturizer',
    volume: '50 ml',
    priceBDT: 1550,
    comparePriceBDT: 1850,
    priceUSD: 13.0,
    status: 'In Stock',
    isFeatured: true,
    keyActive: 'Panthenol 5% · Ceramide NP',
    skinTypes: ['Oily', 'Combination', 'Acne-Prone'],
    routine: 'AM / PM',
    description:
      'Weightless non-comedogenic gel-cream delivering 24-hour hydration with a soft matte, breathable finish.',
    image:
      'https://images.unsplash.com/photo-1556228578-8c89e6adf883?auto=format&fit=crop&w=720&q=80',
    variants: [
      { volume: '50 ml', priceBDT: 1550, priceUSD: 13.0 },
      { volume: '100 ml', priceBDT: 2690, priceUSD: 22.5 },
    ],
  },
  {
    id: 'ev-12',
    code: 'MST-002',
    brand: 'CeraVe',
    name: 'Moisturizing Lotion Daily',
    category: 'Moisturizer',
    volume: '236 ml',
    priceBDT: 1980,
    priceUSD: 16.5,
    status: 'In Stock',
    keyActive: '3 Essential Ceramides · HA',
    skinTypes: ['Dry', 'Sensitive', 'Combination'],
    routine: 'AM / PM',
    description:
      'Oil-free dermatologist-developed lotion that restores the protective skin barrier for face and body.',
    image:
      'https://images.unsplash.com/photo-1612817288484-6f916006741a?auto=format&fit=crop&w=720&q=80',
    variants: [
      { volume: '88 ml', priceBDT: 920, priceUSD: 7.7 },
      { volume: '236 ml', priceBDT: 1980, priceUSD: 16.5 },
    ],
  },
  {
    id: 'ev-13',
    code: 'MST-003',
    brand: 'Illiyoon',
    name: 'Ceramide Ato Concentrate Cream',
    category: 'Moisturizer',
    volume: '200 ml',
    priceBDT: 2250,
    priceUSD: 18.8,
    status: 'In Stock',
    keyActive: 'Ceramide Capsules · Perilla',
    skinTypes: ['Dry', 'Sensitive'],
    routine: 'PM',
    description:
      'Rich cocooning barrier cream with melting ceramide capsules ideal for compromised or dry winter skin.',
    image:
      'https://images.unsplash.com/photo-1556228578-8c89e6adf883?auto=format&fit=crop&w=720&q=80',
    variants: [
      { volume: '75 ml', priceBDT: 1180, priceUSD: 9.8 },
      { volume: '200 ml', priceBDT: 2250, priceUSD: 18.8 },
    ],
  },
  {
    id: 'ev-14',
    code: 'SPF-001',
    brand: 'Beauty of Joseon',
    name: 'Relief Sun Rice + Probiotics SPF50+',
    category: 'Sunscreen',
    volume: '50 ml',
    priceBDT: 1690,
    comparePriceBDT: 1990,
    priceUSD: 14.1,
    status: 'In Stock',
    isFeatured: true,
    keyActive: 'Rice Extract 30% · SPF50+ PA++++',
    skinTypes: ['Dry', 'Combination', 'Sensitive'],
    routine: 'AM',
    description:
      'Organic cream sunscreen that absorbs with zero white cast and leaves skin naturally hydrated and calm.',
    image:
      'https://images.unsplash.com/photo-1556229010-aa3f7ff66b24?auto=format&fit=crop&w=720&q=80',
    variants: [{ volume: '50 ml', priceBDT: 1690, priceUSD: 14.1 }],
  },
  {
    id: 'ev-15',
    code: 'SPF-002',
    brand: 'Evoria Lab',
    name: 'Airy Matte Invisible UV Fluid',
    category: 'Sunscreen',
    volume: '50 ml',
    priceBDT: 1490,
    priceUSD: 12.5,
    status: 'In Stock',
    isNew: true,
    keyActive: 'Niacinamide · SPF50+ PA++++',
    skinTypes: ['Oily', 'Acne-Prone', 'Combination'],
    routine: 'AM',
    description:
      'Ultra-lightweight fluid sunscreen built for humid climates with sweat resistance and zero greasy residue.',
    image:
      'https://images.unsplash.com/photo-1580870069867-74c57ee1bb07?auto=format&fit=crop&w=720&q=80',
    variants: [{ volume: '50 ml', priceBDT: 1490, priceUSD: 12.5 }],
  },
  {
    id: 'ev-16',
    code: 'SPF-003',
    brand: 'Isntree',
    name: 'Hyaluronic Acid Watery Sun Gel',
    category: 'Sunscreen',
    volume: '50 ml',
    priceBDT: 1750,
    priceUSD: 14.6,
    status: 'Low Stock',
    keyActive: '8 Hyaluronic Acids · Ceramide',
    skinTypes: ['Dry', 'Combination', 'Sensitive'],
    routine: 'AM',
    description:
      'Serum-like daily sun gel packed with eight types of hyaluronic acid for fresh, zero-cast UV protection.',
    image:
      'https://images.unsplash.com/photo-1580870069867-74c57ee1bb07?auto=format&fit=crop&w=720&q=80',
    variants: [{ volume: '50 ml', priceBDT: 1750, priceUSD: 14.6 }],
  },
  {
    id: 'ev-17',
    code: 'EXF-001',
    brand: 'Paula’s Choice',
    name: 'Skin Perfecting 2% BHA Liquid',
    category: 'Exfoliant',
    volume: '118 ml',
    priceBDT: 3250,
    comparePriceBDT: 3750,
    priceUSD: 27.0,
    status: 'In Stock',
    keyActive: 'Salicylic Acid 2% · Green Tea',
    skinTypes: ['Oily', 'Acne-Prone', 'Combination'],
    routine: 'PM',
    description:
      'Cult-classic leave-on exfoliant that unclogs congested pores, clears blackheads, and refines skin tone.',
    image:
      'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=720&q=80',
    variants: [
      { volume: '30 ml', priceBDT: 1290, priceUSD: 10.8 },
      { volume: '118 ml', priceBDT: 3250, priceUSD: 27.0 },
    ],
  },
  {
    id: 'ev-18',
    code: 'EXF-002',
    brand: 'The Ordinary',
    name: 'Glycolic Acid 7% Toning Solution',
    category: 'Exfoliant',
    volume: '240 ml',
    priceBDT: 1850,
    priceUSD: 15.4,
    status: 'In Stock',
    keyActive: 'Glycolic Acid 7% · Aloe',
    skinTypes: ['Combination', 'Oily', 'Dry'],
    routine: 'PM',
    description:
      'Exfoliating AHA tonic that gently resurfaces dull skin for smoother texture and clearer radiance.',
    image:
      'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=720&q=80',
    variants: [{ volume: '240 ml', priceBDT: 1850, priceUSD: 15.4 }],
  },
  {
    id: 'ev-19',
    code: 'EYE-001',
    brand: 'Evoria Lab',
    name: 'Peptide Lift Eye Serum',
    category: 'Eye Care',
    volume: '15 ml',
    priceBDT: 1420,
    priceUSD: 11.9,
    status: 'In Stock',
    isNew: true,
    keyActive: 'Caffeine 5% · Tri-Peptides',
    skinTypes: ['Sensitive', 'Dry', 'Combination'],
    routine: 'AM / PM',
    description:
      'Cooling under-eye serum formulated to reduce morning puffiness and brighten the appearance of dark circles.',
    image:
      'https://images.unsplash.com/photo-1617897903246-719242758050?auto=format&fit=crop&w=720&q=80',
    variants: [{ volume: '15 ml', priceBDT: 1420, priceUSD: 11.9 }],
  },
  {
    id: 'ev-20',
    code: 'EYE-002',
    brand: 'Beauty of Joseon',
    name: 'Revive Eye Serum Ginseng + Retinal',
    category: 'Eye Care',
    volume: '30 ml',
    priceBDT: 1890,
    priceUSD: 15.8,
    status: 'Out of Stock',
    keyActive: 'Ginseng 10% · Liposome Retinal',
    skinTypes: ['Dry', 'Combination', 'Sensitive'],
    routine: 'PM',
    description:
      'Nourishing retinal eye treatment that softens fine lines and improves elasticity around the delicate eye area.',
    image:
      'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=720&q=80',
    variants: [{ volume: '30 ml', priceBDT: 1890, priceUSD: 15.8 }],
  },
  {
    id: 'ev-21',
    code: 'MSK-001',
    brand: 'Evoria Lab',
    name: 'Kaolin Pore Detox Clay Mask',
    category: 'Mask',
    volume: '100 g',
    priceBDT: 1390,
    priceUSD: 11.6,
    status: 'In Stock',
    keyActive: 'Kaolin Clay · Centella · Charcoal',
    skinTypes: ['Oily', 'Acne-Prone', 'Combination'],
    routine: 'PM',
    description:
      'Non-drying creamy clay mask that draws out congestion and refines pores in 10 minutes flat.',
    image:
      'https://images.unsplash.com/photo-1596755389378-c31d21fd1273?auto=format&fit=crop&w=720&q=80',
    variants: [{ volume: '100 g', priceBDT: 1390, priceUSD: 11.6 }],
  },
  {
    id: 'ev-22',
    code: 'MSK-002',
    brand: 'Laneige',
    name: 'Water Sleeping Mask EX',
    category: 'Mask',
    volume: '70 ml',
    priceBDT: 2850,
    priceUSD: 23.8,
    status: 'In Stock',
    keyActive: 'Probiotic Complex · Squalane',
    skinTypes: ['Dry', 'Combination', 'Sensitive'],
    routine: 'PM',
    description:
      'Overnight gel mask that locks in moisture while you sleep for rested, radiant skin by morning.',
    image:
      'https://images.unsplash.com/photo-1556228578-8c89e6adf883?auto=format&fit=crop&w=720&q=80',
    variants: [
      { volume: '25 ml', priceBDT: 1190, priceUSD: 9.9 },
      { volume: '70 ml', priceBDT: 2850, priceUSD: 23.8 },
    ],
  },
];

export function formatMoney(amountBDT, currency = 'BDT', exactUSD = null) {
  const { symbol } = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.BDT;
  if (currency === 'USD') {
    const usd = exactUSD !== null && exactUSD !== undefined ? Number(exactUSD) : Number(amountBDT) / 120;
    return `${symbol}${usd.toFixed(2)}`;
  }
  return `${symbol}${Math.round(Number(amountBDT) || 0).toLocaleString('en-US')}`;
}

export function formatPrice(product, currency = 'BDT') {
  return formatMoney(product.priceBDT, currency, product.priceUSD);
}

export function getDiscountPercent(product) {
  const price = Number(product.priceBDT) || 0;
  const compare = Number(product.comparePriceBDT) || 0;
  if (!compare || compare <= price) return 0;
  return Math.round(((compare - price) / compare) * 100);
}

export const COMBOS = [
  {
    id: 'combo-1',
    name: 'Daily Hydration Set',
    tag: 'Save ৳650',
    items: [
      'Pure Calm Gel Cleanser (150 ml)',
      'Rice Water Barrier Toner (200 ml)',
      'Cloud Barrier Gel Cream (50 ml)',
    ],
    priceBDT: 3600,
    comparePriceBDT: 4250,
    description:
      'Complete morning and night cleansing, toning, and lightweight moisture routine.',
    image:
      'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=1000&q=80',
    inStock: true,
  },
  {
    id: 'combo-2',
    name: 'Clear Skin Duo',
    tag: 'Save ৳500',
    items: [
      'Clarify Niacinamide 10% Serum (30 ml)',
      'Skin Perfecting 2% BHA Liquid (118 ml)',
    ],
    priceBDT: 4100,
    comparePriceBDT: 4600,
    description:
      'Targeted oil-control and pore-refining combo for oily and acne-prone skin.',
    image:
      'https://images.unsplash.com/photo-1620916297397-a4a5402a3c6c?auto=format&fit=crop&w=1000&q=80',
    inStock: true,
  },
  {
    id: 'combo-3',
    name: 'AM Glow & Protect',
    tag: 'Save ৳590',
    items: [
      'Lumina Vitamin C 15% Drops (30 ml)',
      'Relief Sun Rice + Probiotics SPF50+ (50 ml)',
    ],
    priceBDT: 2890,
    comparePriceBDT: 3480,
    description:
      'Brightening vitamin C serum paired with lightweight zero-white-cast daily SPF.',
    image:
      'https://images.unsplash.com/photo-1556229010-aa3f7ff66b24?auto=format&fit=crop&w=1000&q=80',
    inStock: true,
  },
];

export const BANNER_IMAGE =
  'https://images.unsplash.com/photo-1556228578-8c89e6adf883?auto=format&fit=crop&w=1600&q=85';
