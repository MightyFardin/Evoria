import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { LayoutGrid, List, MessageCircle } from 'lucide-react';
import Header from './components/Header';
import ComboSection from './components/ComboSection';
import ProductCard from './components/ProductCard';
import ProductTable from './components/ProductTable';
import ProductModal from './components/ProductModal';
import CartDrawer from './components/CartDrawer';
import CustomSelect from './components/CustomSelect';
import AdminPage from './pages/AdminPage';
import {
  BANNER_IMAGE,
  COMBOS as SAMPLE_COMBOS,
  PRODUCTS as SAMPLE_PRODUCTS,
  formatMoney,
  getDiscountPercent,
} from './data/products';
import { getOptimizedImageUrl } from './lib/cloudinary';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_SITE_SETTINGS,
  buildMessengerUrl,
  buildWhatsAppUrl,
  mergeSettings,
} from './lib/settings';
import {
  createSupabaseCombo,
  createSupabaseProduct,
  deleteSupabaseCombo,
  deleteSupabaseProduct,
  fetchSiteSettings,
  fetchSupabaseCombos,
  fetchSupabaseProducts,
  isSupabaseConfigured,
  renameSupabaseProductField,
  saveSiteSettings,
  updateSupabaseCombo,
  updateSupabaseProduct,
  updateSupabaseProductOrder,
} from './lib/supabase';

const BAG_STORAGE_KEY = 'evoria_bag_v1';
const WISHLIST_STORAGE_KEY = 'evoria_wishlist_v1';
const THEME_STORAGE_KEY = 'evoria_theme_v1';

function getNormalizedPath() {
  const path = window.location.pathname.replace(/\/+$/, '');
  return path === '' ? '/' : path;
}

export default function App() {
  const [route, setRoute] = useState(getNormalizedPath);
  const [settings, setSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light') return false;
      if (saved === 'dark') return true;
    } catch {
      // ignore storage errors
    }
    return true;
  });
  const [currency, setCurrency] = useState('BDT');
  const [viewMode, setViewMode] = useState('grid');
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeBrand, setActiveBrand] = useState('All');
  const [sortBy, setSortBy] = useState('featured');
  const [selectedItem, setSelectedItem] = useState(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);
  const [savedIds, setSavedIds] = useState(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    setBannerImgFailed(false);
  }, [settings.bannerImage]);

  const [bag, setBag] = useState(() => {
    try {
      const saved = localStorage.getItem(BAG_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [products, setProducts] = useState(SAMPLE_PRODUCTS);
  const [combos, setCombos] = useState(SAMPLE_COMBOS);
  const [loadingDb, setLoadingDb] = useState(isSupabaseConfigured);
  const [dbError, setDbError] = useState('');

  const isAdminRoute = route === '/admin';

  useEffect(() => {
    try {
      localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bag));
    } catch {
      // ignore storage quota errors
    }
  }, [bag]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // ignore storage quota errors
    }
  }, [savedIds]);

  const toggleSaved = useCallback((productId) => {
    setSavedIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  }, []);

  const syncItemFromUrl = useCallback(
    (prodList, comboList) => {
      if (getNormalizedPath() === '/admin') return;
      const params = new URLSearchParams(window.location.search);
      const prodParam = params.get('product');
      const comboParam = params.get('combo');

      if (prodParam) {
        const needle = prodParam.trim().toLowerCase();
        const found = prodList.find(
          (p) =>
            String(p.code || '').toLowerCase() === needle ||
            String(p.id || '').toLowerCase() === needle
        );
        setSelectedItem(found ? { ...found, isCombo: false } : null);
      } else if (comboParam) {
        const needle = comboParam.trim().toLowerCase();
        const found = comboList.find(
          (c) => String(c.id || '').toLowerCase() === needle
        );
        setSelectedItem(found ? { ...found, isCombo: true } : null);
      } else {
        setSelectedItem(null);
      }
    },
    []
  );

  const navigate = (to) => {
    const target = to === '/admin' ? '/admin' : '/';
    if (window.location.pathname !== target || window.location.search) {
      window.history.pushState({}, '', target);
    }
    setRoute(target);
    setSelectedItem(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  useEffect(() => {
    const onPop = () => {
      setRoute(getNormalizedPath());
      syncItemFromUrl(products, combos);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [products, combos, syncItemFromUrl]);

  useEffect(() => {
    if (!loadingDb && !isAdminRoute) {
      syncItemFromUrl(products, combos);
    }
  }, [loadingDb, isAdminRoute]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    if (!isAdminRoute) {
      document.title = selectedItem
        ? `${selectedItem.name} — ${settings.siteName || 'Evoria'}`
        : `${settings.siteName || 'Evoria'} — Where Beauty Meets Elegance.`;
    }
  }, [settings.siteName, isAdminRoute, selectedItem]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    setLoadingDb(true);

    Promise.all([
      fetchSupabaseProducts(),
      fetchSupabaseCombos().catch(() => []),
      fetchSiteSettings().catch(() => null),
    ])
      .then(([productRows, comboRows, remoteSettings]) => {
        if (cancelled) return;
        if (productRows.length > 0) setProducts(productRows);
        if (comboRows.length > 0) setCombos(comboRows);
        if (remoteSettings) {
          const merged = mergeSettings(remoteSettings);
          setSettings(merged);
          let savedTheme = null;
          try {
            savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
          } catch {
            // ignore storage errors
          }
          if (savedTheme !== 'light' && savedTheme !== 'dark') {
            setDarkMode(merged.defaultTheme !== 'light');
          }
          setCurrency(merged.defaultCurrency === 'USD' ? 'USD' : 'BDT');
          setViewMode(merged.defaultView === 'list' ? 'list' : 'grid');
        }
        setDbError('');
      })
      .catch((err) => {
        if (!cancelled) setDbError(err.message || 'Could not load catalog');
      })
      .finally(() => {
        if (!cancelled) setLoadingDb(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleAddToBag = (entry) => {
    setBag((prev) => {
      const existing = prev.find((item) => item.key === entry.key);
      if (existing) {
        return prev.map((item) =>
          item.key === entry.key ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { ...entry, qty: 1 }];
    });
  };

  const handleUpdateBagQty = (key, nextQty) => {
    if (nextQty <= 0) {
      setBag((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    setBag((prev) =>
      prev.map((item) => (item.key === key ? { ...item, qty: nextQty } : item))
    );
  };

  const handleRemoveFromBag = (key) => {
    setBag((prev) => prev.filter((item) => item.key !== key));
  };

  const handleToggleTheme = () => {
    setDarkMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleSaveSettings = async (nextConfig) => {
    const merged = mergeSettings(nextConfig);
    const defaultThemeChanged = merged.defaultTheme !== settings.defaultTheme;
    const defaultCurrencyChanged =
      merged.defaultCurrency !== settings.defaultCurrency;
    const defaultViewChanged = merged.defaultView !== settings.defaultView;
    if (isSupabaseConfigured) {
      await saveSiteSettings(merged);
    }
    setSettings(merged);
    if (defaultThemeChanged) {
      const nextDark = merged.defaultTheme !== 'light';
      setDarkMode(nextDark);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, nextDark ? 'dark' : 'light');
      } catch {
        // ignore storage errors
      }
    }
    if (defaultCurrencyChanged) {
      setCurrency(merged.defaultCurrency === 'USD' ? 'USD' : 'BDT');
    }
    if (defaultViewChanged) {
      setViewMode(merged.defaultView === 'list' ? 'list' : 'grid');
    }
  };

  const handleCreateProduct = async (payload) => {
    if (isSupabaseConfigured) {
      const created = await createSupabaseProduct(payload);
      setProducts((prev) => [created, ...prev]);
    } else {
      setProducts((prev) => [{ ...payload, id: `local-${Date.now()}` }, ...prev]);
    }
  };

  const handleUpdateProduct = async (id, payload) => {
    if (isSupabaseConfigured) {
      const updated = await updateSupabaseProduct(id, payload);
      setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
    } else {
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...payload, id } : p))
      );
    }
  };

  const handleDeleteProduct = async (id) => {
    if (isSupabaseConfigured) await deleteSupabaseProduct(id);
    setProducts((prev) => prev.filter((p) => p.id !== id));
    if (selectedItem?.id === id) setSelectedItem(null);
  };

  const handleReorderProducts = async (reordered) => {
    setProducts(reordered);
    if (isSupabaseConfigured) {
      await updateSupabaseProductOrder(
        reordered.map((p) => ({ id: p.id, sortOrder: p.sortOrder }))
      );
    }
  };

  const handleRenameProductField = async (field, fromValue, toValue) => {
    const column = field === 'brand' ? 'brand' : 'category';
    const matching = products.filter(
      (p) =>
        String(p[field] || '').trim().toLowerCase() ===
        String(fromValue || '').trim().toLowerCase()
    );
    if (isSupabaseConfigured && matching.length > 0) {
      const uniqueOriginals = Array.from(
        new Set(matching.map((p) => p[field]))
      );
      await Promise.all(
        uniqueOriginals.map((orig) =>
          renameSupabaseProductField(column, orig, toValue)
        )
      );
    }
    setProducts((prev) =>
      prev.map((p) =>
        String(p[field] || '').trim().toLowerCase() ===
        String(fromValue || '').trim().toLowerCase()
          ? { ...p, [field]: toValue }
          : p
      )
    );
  };

  const handleCreateCombo = async (payload) => {
    if (isSupabaseConfigured) {
      const created = await createSupabaseCombo(payload);
      setCombos((prev) => [created, ...prev]);
    } else {
      setCombos((prev) => [{ ...payload, id: `combo-${Date.now()}` }, ...prev]);
    }
  };

  const handleUpdateCombo = async (id, payload) => {
    if (isSupabaseConfigured) {
      const updated = await updateSupabaseCombo(id, payload);
      setCombos((prev) => prev.map((c) => (c.id === id ? updated : c)));
    } else {
      setCombos((prev) =>
        prev.map((c) => (c.id === id ? { ...payload, id } : c))
      );
    }
  };

  const handleDeleteCombo = async (id) => {
    if (isSupabaseConfigured) await deleteSupabaseCombo(id);
    setCombos((prev) => prev.filter((c) => c.id !== id));
    if (selectedItem?.id === id) setSelectedItem(null);
  };

  const openProduct = (product) => {
    const next = { ...product, isCombo: false };
    setSelectedItem(next);
    const key = encodeURIComponent(product.code || product.id);
    window.history.pushState({ evoriaModal: true }, '', `/?product=${key}`);
  };

  const openCombo = (combo) => {
    const next = { ...combo, isCombo: true };
    setSelectedItem(next);
    const key = encodeURIComponent(combo.id);
    window.history.pushState({ evoriaModal: true }, '', `/?combo=${key}`);
  };

  const closeModal = useCallback(() => {
    setSelectedItem(null);
    const params = new URLSearchParams(window.location.search);
    if (params.has('product') || params.has('combo')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const openSavedTab = () => {
    setActiveCategory('Saved');
    setActiveBrand('All');
    setSearch('');
    document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
  };

  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);
  const savedCount = useMemo(
    () => products.filter((p) => savedSet.has(p.id)).length,
    [products, savedSet]
  );

  const bagCount = useMemo(
    () => bag.reduce((sum, item) => sum + item.qty, 0),
    [bag]
  );

  // Featured offers first, then biggest discount (#8)
  const offerProducts = useMemo(
    () =>
      products
        .filter((p) => getDiscountPercent(p) > 0)
        .sort((a, b) => {
          if (Boolean(a.isFeatured) !== Boolean(b.isFeatured)) {
            return a.isFeatured ? -1 : 1;
          }
          return getDiscountPercent(b) - getDiscountPercent(a);
        }),
    [products]
  );

  const hasNewProducts = useMemo(
    () => products.some((p) => p.isNew),
    [products]
  );

  const brands = useMemo(() => {
    const names = Array.from(
      new Set(products.map((p) => p.brand).filter(Boolean))
    );
    return ['All', ...names.sort((a, b) => a.localeCompare(b))];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = products.filter((p) => {
      if (activeCategory === 'Saved' && !savedSet.has(p.id)) {
        return false;
      }
      if (activeCategory === 'Offers' && getDiscountPercent(p) === 0) {
        return false;
      }
      if (activeCategory === 'New' && !p.isNew) {
        return false;
      }
      if (
        activeCategory !== 'All' &&
        activeCategory !== 'Offers' &&
        activeCategory !== 'New' &&
        activeCategory !== 'Saved' &&
        p.category !== activeCategory
      ) {
        return false;
      }
      if (activeBrand !== 'All' && p.brand !== activeBrand) {
        return false;
      }
      if (q) {
        const hay = `${p.name} ${p.brand} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.priceBDT - b.priceBDT);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.priceBDT - a.priceBDT);
    }
    // Featured sort: featured items first, then manual sortOrder (#8)
    return [...list].sort((a, b) => {
      if (Boolean(a.isFeatured) !== Boolean(b.isFeatured)) {
        return a.isFeatured ? -1 : 1;
      }
      return (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0);
    });
  }, [products, activeCategory, activeBrand, savedSet, search, sortBy]);

  const showHomeSections =
    !search.trim() && activeCategory === 'All' && activeBrand === 'All';

  const gridColsClass =
    settings.productsPerRow === 3
      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-3'
      : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4';

  const dynamicCategories = useMemo(() => {
    const base =
      Array.isArray(settings.categories) && settings.categories.length
        ? settings.categories
        : DEFAULT_CATEGORIES;
    const seen = new Set(base.map((c) => c.toLowerCase()));
    const extra = [];
    for (const p of products) {
      const cat = String(p.category || '').trim();
      if (cat && !seen.has(cat.toLowerCase())) {
        seen.add(cat.toLowerCase());
        extra.push(cat);
      }
    }
    return [...base, ...extra];
  }, [settings.categories, products]);

  const tabs = [
    'All',
    ...(offerProducts.length ? ['Offers'] : []),
    ...(hasNewProducts ? ['New'] : []),
    ...(savedCount > 0 || activeCategory === 'Saved' ? ['Saved'] : []),
    ...dynamicCategories,
  ];

  const footerMessenger = settings.messengerHandle?.trim()
    ? buildMessengerUrl(settings)
    : '';
  const footerWhatsApp = settings.whatsappNumber
    ? buildWhatsAppUrl(
        settings,
        `Hi ${settings.siteName || 'Evoria'}, I have a question.`
      )
    : '';

  const bannerSrc = getOptimizedImageUrl(
    bannerImgFailed ? BANNER_IMAGE : settings.bannerImage || BANNER_IMAGE,
    {
      width: 1600,
      fit: 'cover',
    }
  );

  if (isAdminRoute) {
    return (
      <AdminPage
        products={products}
        combos={combos}
        currency={currency}
        darkMode={darkMode}
        onToggleTheme={handleToggleTheme}
        settings={settings}
        onBackToStore={() => navigate('/')}
        onSaveSettings={handleSaveSettings}
        onCreateProduct={handleCreateProduct}
        onUpdateProduct={handleUpdateProduct}
        onDeleteProduct={handleDeleteProduct}
        onReorderProducts={handleReorderProducts}
        onRenameProductField={handleRenameProductField}
        onCreateCombo={handleCreateCombo}
        onUpdateCombo={handleUpdateCombo}
        onDeleteCombo={handleDeleteCombo}
      />
    );
  }

  return (
    <div id="top" className="min-h-screen flex flex-col">
      <Header
        settings={settings}
        darkMode={darkMode}
        onToggleTheme={handleToggleTheme}
        currency={currency}
        onToggleCurrency={() =>
          setCurrency((c) => (c === 'BDT' ? 'USD' : 'BDT'))
        }
        search={search}
        onSearchChange={setSearch}
        hasCombos={combos.length > 0 && settings.showCombosSection}
        hasOffers={offerProducts.length > 0 && settings.showOffersSection}
        savedCount={savedCount}
        onOpenSaved={openSavedTab}
        bagCount={bagCount}
        onOpenBag={() => setBagOpen(true)}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-12">
        {dbError && (
          <div className="mb-5 text-xs text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900 rounded-lg px-3.5 py-2.5 no-print">
            {dbError}
          </div>
        )}

        {/* Dynamic Responsive Banner */}
        {showHomeSections && settings.showBanner && (
          <section className="relative rounded-xl overflow-hidden mb-10 sm:mb-12 aspect-[16/9] sm:aspect-[21/9] min-h-[220px] max-h-[400px] w-full flex items-end bg-neutral-900">
            {bannerSrc && (
              <img
                src={bannerSrc}
                alt={settings.bannerTitle || settings.siteName}
                onError={() => {
                  if (!bannerImgFailed) setBannerImgFailed(true);
                }}
                className="absolute inset-0 w-full h-full object-cover object-center opacity-80"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/10" />

            <div className="relative z-10 w-full p-5 sm:p-8 lg:p-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white leading-none">
                  {settings.bannerTitle || settings.siteName || 'Evoria'}
                </h1>
                {settings.bannerSubtitle && (
                  <p className="text-sm sm:text-base text-neutral-200 mt-2">
                    {settings.bannerSubtitle}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2.5 no-print shrink-0">
                {combos.length > 0 &&
                  settings.showCombosSection &&
                  settings.bannerCtaPrimary && (
                    <a
                      href="#combos"
                      className="px-4 py-2 rounded-lg bg-white text-neutral-900 hover:bg-neutral-100 text-xs sm:text-sm font-semibold transition-colors"
                    >
                      {settings.bannerCtaPrimary}
                    </a>
                  )}
                {settings.bannerCtaSecondary && (
                  <a
                    href="#products"
                    className="px-4 py-2 rounded-lg border border-white/50 text-white hover:bg-white/10 text-xs sm:text-sm font-medium transition-colors"
                  >
                    {settings.bannerCtaSecondary}
                  </a>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Combo Offers */}
        {showHomeSections && settings.showCombosSection && !loadingDb && (
          <ComboSection
            combos={combos}
            currency={currency}
            heading={settings.combosHeading || 'Combo Offers'}
            imageFit={settings.imageFit}
            onSelect={openCombo}
          />
        )}

        {/* Current Offers */}
        {showHomeSections &&
          settings.showOffersSection &&
          !loadingDb &&
          offerProducts.length > 0 && (
            <section id="offers" className="mb-12 sm:mb-14 scroll-mt-20">
              <div className="flex items-baseline justify-between mb-4">
                <h2 className="text-lg sm:text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
                  {settings.offersHeading || 'Current Offers'}
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveCategory('Offers')}
                  className="text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white underline underline-offset-4 no-print"
                >
                  View all ({offerProducts.length})
                </button>
              </div>

              <div
                className={`grid ${gridColsClass} gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8`}
              >
                {offerProducts
                  .slice(0, settings.productsPerRow === 3 ? 3 : 4)
                  .map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      currency={currency}
                      imageFit={settings.imageFit}
                      isSaved={savedSet.has(product.id)}
                      onToggleSave={toggleSaved}
                      onAddToBag={handleAddToBag}
                      onSelect={openProduct}
                    />
                  ))}
              </div>
            </section>
          )}

        {/* Products Catalog */}
        <section id="products" className="scroll-mt-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 border-b border-[#e5e0d8] dark:border-neutral-800 pb-3 mb-4 no-print">
            <div className="flex items-center gap-4 sm:gap-5 overflow-x-auto scrollbar-none -mb-px md:-mb-[13px] pb-2 md:pb-0">
              {tabs.map((tab) => {
                const active = activeCategory === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveCategory(tab)}
                    className={`shrink-0 pb-2 md:pb-3 text-sm border-b-2 transition-colors ${
                      active
                        ? 'font-semibold text-neutral-900 dark:text-white border-neutral-900 dark:border-white'
                        : 'text-neutral-500 dark:text-neutral-400 border-transparent hover:text-neutral-900 dark:hover:text-neutral-200'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
              <CustomSelect
                variant="ghost"
                align="right"
                ariaLabel="Sort"
                value={sortBy}
                onChange={setSortBy}
                options={[
                  { value: 'featured', label: 'Featured' },
                  { value: 'price-asc', label: 'Price: Low to High' },
                  { value: 'price-desc', label: 'Price: High to Low' },
                ]}
              />

              <div className="flex items-center gap-1 border-l border-[#e5e0d8] dark:border-neutral-800 pl-3">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  className={`p-1 rounded transition-colors ${
                    viewMode === 'grid'
                      ? 'text-neutral-900 dark:text-white'
                      : 'text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="Price list view"
                  className={`p-1 rounded transition-colors ${
                    viewMode === 'list'
                      ? 'text-neutral-900 dark:text-white'
                      : 'text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {settings.showBrandFilter && brands.length > 2 && (
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none mb-6 sm:mb-7 no-print">
              <span className="text-[11px] text-neutral-400 shrink-0 mr-1">
                Brands
              </span>
              {brands.map((brand) => {
                const active = activeBrand === brand;
                return (
                  <button
                    key={brand}
                    type="button"
                    onClick={() => setActiveBrand(brand)}
                    className={`shrink-0 px-2.5 py-1 rounded-full text-xs border transition-colors ${
                      active
                        ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-900 dark:border-white font-medium'
                        : 'bg-[#fcfbf9] dark:bg-[#141414] text-neutral-600 dark:text-neutral-400 border-[#e5e0d8] dark:border-neutral-800 hover:border-[#bfb6a8] dark:hover:border-neutral-600'
                    }`}
                  >
                    {brand}
                  </button>
                );
              })}
            </div>
          )}

          {loadingDb ? (
            <div
              className={`grid ${gridColsClass} gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8`}
            >
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i}>
                  <div className="aspect-[4/5] rounded-lg bg-[#efece6] dark:bg-neutral-800/60 mb-3 animate-pulse" />
                  <div className="h-3 w-1/3 rounded bg-[#efece6] dark:bg-neutral-800/60 mb-2" />
                  <div className="h-3.5 w-3/4 rounded bg-[#efece6] dark:bg-neutral-800/60 mb-2" />
                  <div className="h-3.5 w-1/4 rounded bg-[#efece6] dark:bg-neutral-800/60" />
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-3">
                {activeCategory === 'Saved'
                  ? 'No saved items yet.'
                  : 'No products found.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setActiveCategory('All');
                  setActiveBrand('All');
                }}
                className="text-xs font-semibold text-neutral-900 dark:text-white underline underline-offset-4"
              >
                Show all products
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div
              className={`grid ${gridColsClass} gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8`}
            >
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  currency={currency}
                  imageFit={settings.imageFit}
                  isSaved={savedSet.has(product.id)}
                  onToggleSave={toggleSaved}
                  onAddToBag={handleAddToBag}
                  onSelect={openProduct}
                />
              ))}
            </div>
          ) : (
            <ProductTable
              products={filteredProducts}
              currency={currency}
              imageFit={settings.imageFit}
              onSelect={openProduct}
            />
          )}
        </section>
      </main>

      {/* Delivery Info Strip (#4) */}
      {settings.showDeliveryStrip && (
        <section className="border-t border-[#e5e0d8] dark:border-neutral-800 bg-[#efece6]/50 dark:bg-[#111111]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-center sm:justify-between gap-x-6 gap-y-2 text-xs text-neutral-700 dark:text-neutral-300">
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 tabular-nums">
              <span>
                Inside Dhaka:{' '}
                <strong className="text-neutral-900 dark:text-white">
                  {formatMoney(settings.deliveryDhaka, currency)}
                </strong>
              </span>
              <span className="text-neutral-400 hidden sm:inline">·</span>
              <span>
                Outside Dhaka:{' '}
                <strong className="text-neutral-900 dark:text-white">
                  {formatMoney(settings.deliveryOutside, currency)}
                </strong>
              </span>
            </div>
            {settings.deliveryNote && (
              <span className="text-neutral-500 dark:text-neutral-400">
                {settings.deliveryNote}
              </span>
            )}
          </div>
        </section>
      )}

      {/* Dynamic Footer */}
      <footer className="border-t border-[#e5e0d8] dark:border-neutral-800 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-neutral-500 dark:text-neutral-400">
          <div className="space-y-1">
            <p className="font-bold text-neutral-900 dark:text-white text-sm">
              {settings.footerBrandText || settings.siteName || 'Evoria'}
            </p>
            {(settings.footerNote || settings.footerAddress) && (
              <p>
                {[settings.footerNote, settings.footerAddress]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
            {(settings.phoneDisplay || settings.email) && (
              <p>
                {[settings.phoneDisplay, settings.email]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {footerWhatsApp && (
              <a
                href={footerWhatsApp}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                WhatsApp
              </a>
            )}
            {footerMessenger && (
              <a
                href={footerMessenger}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                Messenger
              </a>
            )}
            {settings.facebookUrl && (
              <a
                href={settings.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                Facebook
              </a>
            )}
            {settings.instagramUrl && (
              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                Instagram
              </a>
            )}
            {settings.tiktokUrl && (
              <a
                href={settings.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                TikTok
              </a>
            )}
            {settings.youtubeUrl && (
              <a
                href={settings.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                YouTube
              </a>
            )}
            {settings.showPrintButton && (
              <button
                type="button"
                onClick={() => window.print()}
                className="hover:text-neutral-900 dark:hover:text-white transition-colors no-print"
              >
                Print price list
              </button>
            )}
            <span>{settings.footerCopyright || '© 2026 Evoria'}</span>
          </div>
        </div>
      </footer>

      <ProductModal
        product={selectedItem}
        currency={currency}
        settings={settings}
        isSaved={Boolean(selectedItem && !selectedItem.isCombo && savedSet.has(selectedItem.id))}
        onToggleSave={toggleSaved}
        onAddToBag={handleAddToBag}
        onClose={closeModal}
      />

      <CartDrawer
        open={bagOpen}
        items={bag}
        currency={currency}
        settings={settings}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateBagQty}
        onRemove={handleRemoveFromBag}
        onClear={() => setBag([])}
      />

      {/* Floating WhatsApp Quick-Chat Button (#9) */}
      {footerWhatsApp && !selectedItem && !bagOpen && (
        <a
          href={footerWhatsApp}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          title="Chat on WhatsApp"
          className="fixed bottom-5 right-5 z-30 no-print h-11 px-4 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 shadow-lg hover:scale-[1.03] active:scale-[0.98] transition-transform inline-flex items-center gap-2 text-xs font-semibold"
        >
          <span className="relative flex items-center">
            <MessageCircle className="w-4 h-4" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-neutral-900 dark:ring-white" />
          </span>
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
      )}
    </div>
  );
}
