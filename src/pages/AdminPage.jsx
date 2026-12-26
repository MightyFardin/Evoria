import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Gift,
  LayoutDashboard,
  Loader2,
  Lock,
  MessageCircle,
  Moon,
  Package,
  Palette,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  Sun,
  Tags,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import ImageUploader from '../components/ImageUploader';
import CustomSelect from '../components/CustomSelect';
import {
  formatMoney,
  formatPrice,
  getDiscountPercent,
} from '../data/products';
import { isCloudinaryConfigured } from '../lib/cloudinary';
import {
  getSupabaseAdminSession,
  isSupabaseConfigured,
  signInSupabaseAdmin,
  signOutSupabaseAdmin,
  verifyAdminPin,
} from '../lib/supabase';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_SITE_SETTINGS,
  buildMessengerUrl,
  buildWhatsAppUrl,
  downloadCatalogCSV,
  downloadCatalogJSON,
} from '../lib/settings';

const NAV_TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'combos', label: 'Combos', icon: Gift },
  { id: 'catalog', label: 'Categories & Brands', icon: Tags },
  { id: 'contact', label: 'Contact', icon: MessageCircle },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'tools', label: 'Tools', icon: Wrench },
];

const EMPTY_PRODUCT = {
  code: '',
  brand: '',
  name: '',
  category: 'Serum',
  volume: '30 ml',
  priceBDT: '',
  comparePriceBDT: '',
  status: 'In Stock',
  isNew: false,
  isFeatured: false,
  keyActive: '',
  description: '',
  image: '',
  variants: [],
};

const EMPTY_COMBO = {
  name: '',
  tag: '',
  itemsText: '',
  priceBDT: '',
  comparePriceBDT: '',
  description: '',
  image: '',
  inStock: true,
};

function ToggleRow({ label, hint, checked, onChange }) {
  return (
    <label className="flex items-center justify-between gap-4 py-2 cursor-pointer">
      <div className="min-w-0">
        <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
          {label}
        </p>
        {hint && (
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {hint}
          </p>
        )}
      </div>
      <input
        type="checkbox"
        checked={Boolean(checked)}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 accent-neutral-900 dark:accent-white shrink-0 cursor-pointer"
      />
    </label>
  );
}

function StatusRow({ label, ok, value, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center justify-between gap-3 py-2.5 px-2 -mx-2 rounded-lg border-b border-[#e5e0d8] dark:border-neutral-800 last:border-b-0 text-sm hover:bg-[#efece6]/60 dark:hover:bg-neutral-800/60 transition-colors text-left"
    >
      <span className="text-neutral-600 dark:text-neutral-400">{label}</span>
      <span
        className={`text-xs font-semibold inline-flex items-center gap-1 ${
          ok
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-amber-600 dark:text-amber-400'
        }`}
      >
        {value}
        <ArrowUpRight className="w-3 h-3 opacity-60" />
      </span>
    </button>
  );
}

const ADMIN_SESSION_KEY = 'evoria_admin_unlocked';

export default function AdminPage({
  products,
  combos,
  currency,
  darkMode,
  onToggleTheme,
  settings,
  onBackToStore,
  onSaveSettings,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
  onReorderProducts,
  onRenameProductField,
  onCreateCombo,
  onUpdateCombo,
  onDeleteCombo,
}) {
  const [unlocked, setUnlocked] = useState(() => {
    try {
      return sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [authMode, setAuthMode] = useState('pin');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [supabaseSession, setSupabaseSession] = useState(null);
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [checkingPin, setCheckingPin] = useState(false);
  const [pinError, setPinError] = useState('');

  const [tab, setTab] = useState('overview');
  const [productSearch, setProductSearch] = useState('');
  const [productFilter, setProductFilter] = useState('all');
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCat, setEditingCat] = useState(null);
  const [editingCatVal, setEditingCatVal] = useState('');
  const [showAddBrand, setShowAddBrand] = useState(false);
  const [newBrandName, setNewBrandName] = useState('');
  const [editingBrand, setEditingBrand] = useState(null);
  const [editingBrandVal, setEditingBrandVal] = useState('');
  const [editingPriceId, setEditingPriceId] = useState(null);
  const [editingPriceVal, setEditingPriceVal] = useState('');
  const [savingPriceId, setSavingPriceId] = useState(null);
  const [restockingId, setRestockingId] = useState(null);
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [comboForm, setComboForm] = useState(EMPTY_COMBO);
  const [draft, setDraft] = useState(settings);
  const [editingId, setEditingId] = useState(null);
  const [uploading, setUploading] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    getSupabaseAdminSession()
      .then((session) => {
        if (session) {
          setSupabaseSession(session);
          setUnlocked(true);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    document.title = `${settings.siteName || 'Evoria'} — Admin`;
  }, [settings.siteName]);

  const categoryList = useMemo(() => {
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

  const categoryCounts = useMemo(() => {
    const counts = {};
    for (const p of products) {
      const key = String(p.category || '').trim().toLowerCase();
      if (key) counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }, [products]);

  const handleAddCategory = async (nameInput, selectInForm = false) => {
    const trimmed = String(nameInput || '').trim();
    if (!trimmed) {
      setError('Enter a category name.');
      return;
    }
    const existing = categoryList.find(
      (c) => c.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) {
      if (selectInForm) {
        setForm((prev) => ({ ...prev, category: existing }));
        setShowAddCategory(false);
        setNewCategoryName('');
      }
      setNotice(`Category "${existing}" already exists.`);
      return;
    }

    const nextCategories = [...categoryList, trimmed];
    setSaving(true);
    setError('');
    try {
      await onSaveSettings({ ...settings, categories: nextCategories });
      if (selectInForm) {
        setForm((prev) => ({ ...prev, category: trimmed }));
        setShowAddCategory(false);
      }
      setNewCategoryName('');
      setNotice(`Added category "${trimmed}".`);
    } catch (err) {
      setError(err.message || 'Could not add category.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    const count = categoryCounts[cat.toLowerCase()] || 0;
    if (count > 0) {
      setError(
        `Cannot remove "${cat}" while ${count} product${
          count === 1 ? ' uses' : 's use'
        } it. Reassign those products first.`
      );
      return;
    }
    if (categoryList.length <= 1) {
      setError('At least one category must remain.');
      return;
    }
    const nextCategories = categoryList.filter((c) => c !== cat);
    setSaving(true);
    setError('');
    try {
      await onSaveSettings({ ...settings, categories: nextCategories });
      if (form.category === cat) {
        setForm((prev) => ({ ...prev, category: nextCategories[0] || '' }));
      }
      setNotice(`Removed category "${cat}".`);
    } catch (err) {
      setError(err.message || 'Could not remove category.');
    } finally {
      setSaving(false);
    }
  };

  const handleMoveCategory = async (idx, dir) => {
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= categoryList.length) return;
    const next = [...categoryList];
    const [moved] = next.splice(idx, 1);
    next.splice(swapIdx, 0, moved);
    setError('');
    try {
      await onSaveSettings({ ...settings, categories: next });
    } catch (err) {
      setError(err.message || 'Could not reorder categories.');
    }
  };

  const handleRenameCategory = async (oldCat) => {
    const trimmed = String(editingCatVal || '').trim();
    if (!trimmed) {
      setError('Enter a category name.');
      return;
    }
    if (trimmed === oldCat) {
      setEditingCat(null);
      setEditingCatVal('');
      return;
    }
    const existing = categoryList.find(
      (c) => c.toLowerCase() === trimmed.toLowerCase()
    );
    const isMerge = Boolean(
      existing && existing.toLowerCase() !== oldCat.toLowerCase()
    );
    const targetName = isMerge ? existing : trimmed;
    const affected = categoryCounts[oldCat.toLowerCase()] || 0;

    setSaving(true);
    setError('');
    try {
      if (affected > 0 && onRenameProductField) {
        await onRenameProductField('category', oldCat, targetName);
      }
      const nextCategories = isMerge
        ? categoryList.filter((c) => c !== oldCat)
        : categoryList.map((c) => (c === oldCat ? targetName : c));
      await onSaveSettings({ ...settings, categories: nextCategories });
      if (form.category === oldCat) {
        setForm((prev) => ({ ...prev, category: targetName }));
      }
      setEditingCat(null);
      setEditingCatVal('');
      setNotice(
        isMerge
          ? `Merged "${oldCat}" into "${targetName}"${
              affected > 0
                ? ` (${affected} product${affected === 1 ? '' : 's'} updated).`
                : '.'
            }`
          : `Renamed "${oldCat}" to "${targetName}"${
              affected > 0
                ? ` (${affected} product${affected === 1 ? '' : 's'} updated).`
                : '.'
            }`
      );
    } catch (err) {
      setError(err.message || 'Could not rename category.');
    } finally {
      setSaving(false);
    }
  };

  const brandList = useMemo(() => {
    const base = Array.isArray(settings.brands) ? settings.brands : [];
    const seen = new Set(base.map((b) => b.toLowerCase()));
    const combined = [...base];
    for (const p of products) {
      const brand = String(p.brand || '').trim();
      if (brand && !seen.has(brand.toLowerCase())) {
        seen.add(brand.toLowerCase());
        combined.push(brand);
      }
    }
    return combined.sort((a, b) => a.localeCompare(b));
  }, [settings.brands, products]);

  const brandCounts = useMemo(() => {
    const counts = {};
    for (const p of products) {
      const key = String(p.brand || '').trim().toLowerCase();
      if (key) counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }, [products]);

  const handleAddBrand = async (nameInput, selectInForm = false) => {
    const trimmed = String(nameInput || '').trim();
    if (!trimmed) {
      setError('Enter a brand name.');
      return;
    }
    const existing = brandList.find(
      (b) => b.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) {
      if (selectInForm) {
        setForm((prev) => ({ ...prev, brand: existing }));
        setShowAddBrand(false);
        setNewBrandName('');
      }
      setNotice(`Brand "${existing}" already exists.`);
      return;
    }

    const nextBrands = [...brandList, trimmed].sort((a, b) =>
      a.localeCompare(b)
    );
    setSaving(true);
    setError('');
    try {
      await onSaveSettings({ ...settings, brands: nextBrands });
      if (selectInForm) {
        setForm((prev) => ({ ...prev, brand: trimmed }));
        setShowAddBrand(false);
      }
      setNewBrandName('');
      setNotice(`Added brand "${trimmed}".`);
    } catch (err) {
      setError(err.message || 'Could not add brand.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBrand = async (brand) => {
    const count = brandCounts[brand.toLowerCase()] || 0;
    if (count > 0) {
      setError(
        `Cannot remove "${brand}" while ${count} product${
          count === 1 ? ' uses' : 's use'
        } it. Reassign those products first.`
      );
      return;
    }
    const nextBrands = brandList.filter((b) => b !== brand);
    setSaving(true);
    setError('');
    try {
      await onSaveSettings({ ...settings, brands: nextBrands });
      if (form.brand === brand) {
        setForm((prev) => ({ ...prev, brand: '' }));
      }
      setNotice(`Removed brand "${brand}".`);
    } catch (err) {
      setError(err.message || 'Could not remove brand.');
    } finally {
      setSaving(false);
    }
  };

  const handleRenameBrand = async (oldBrand) => {
    const trimmed = String(editingBrandVal || '').trim();
    if (!trimmed) {
      setError('Enter a brand name.');
      return;
    }
    if (trimmed === oldBrand) {
      setEditingBrand(null);
      setEditingBrandVal('');
      return;
    }
    const existing = brandList.find(
      (b) => b.toLowerCase() === trimmed.toLowerCase()
    );
    const isMerge = Boolean(
      existing && existing.toLowerCase() !== oldBrand.toLowerCase()
    );
    const targetName = isMerge ? existing : trimmed;
    const affected = brandCounts[oldBrand.toLowerCase()] || 0;

    setSaving(true);
    setError('');
    try {
      if (affected > 0 && onRenameProductField) {
        await onRenameProductField('brand', oldBrand, targetName);
      }
      const nextBrands = (
        isMerge
          ? brandList.filter((b) => b !== oldBrand)
          : brandList.map((b) => (b === oldBrand ? targetName : b))
      ).sort((a, b) => a.localeCompare(b));
      await onSaveSettings({ ...settings, brands: nextBrands });
      if (form.brand === oldBrand) {
        setForm((prev) => ({ ...prev, brand: targetName }));
      }
      setEditingBrand(null);
      setEditingBrandVal('');
      setNotice(
        isMerge
          ? `Merged "${oldBrand}" into "${targetName}"${
              affected > 0
                ? ` (${affected} product${affected === 1 ? '' : 's'} updated).`
                : '.'
            }`
          : `Renamed "${oldBrand}" to "${targetName}"${
              affected > 0
                ? ` (${affected} product${affected === 1 ? '' : 's'} updated).`
                : '.'
            }`
      );
    } catch (err) {
      setError(err.message || 'Could not rename brand.');
    } finally {
      setSaving(false);
    }
  };

  const stockAlerts = useMemo(
    () =>
      products.filter(
        (p) => p.status === 'Low Stock' || p.status === 'Out of Stock'
      ),
    [products]
  );

  const isSettingsDirty = useMemo(() => {
    const normalize = (s) =>
      JSON.stringify({
        ...s,
        whatsappNumber: String(s?.whatsappNumber || '').replace(/[^\d]/g, ''),
        usdRate: Number(s?.usdRate) > 0 ? Number(s.usdRate) : 120,
      });
    return normalize(draft) !== normalize(settings);
  }, [draft, settings]);

  const stats = useMemo(() => {
    const offers = products.filter((p) => getDiscountPercent(p) > 0).length;
    const newCount = products.filter((p) => p.isNew).length;
    const lowStock = products.filter((p) => p.status === 'Low Stock').length;
    const soldOut = products.filter((p) => p.status === 'Out of Stock').length;
    const avg = products.length
      ? Math.round(
          products.reduce((sum, p) => sum + (Number(p.priceBDT) || 0), 0) /
            products.length
        )
      : 0;
    return { offers, newCount, lowStock, soldOut, avg };
  }, [products]);

  const filteredList = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    const list = products.filter((p) => {
      if (productFilter === 'offers' && getDiscountPercent(p) === 0) return false;
      if (productFilter === 'new' && !p.isNew) return false;
      if (
        productFilter === 'stock' &&
        p.status !== 'Low Stock' &&
        p.status !== 'Out of Stock'
      ) {
        return false;
      }
      if (q) {
        return `${p.name} ${p.brand} ${p.category} ${p.code}`
          .toLowerCase()
          .includes(q);
      }
      return true;
    });
    if (productFilter === 'price') {
      return [...list].sort(
        (a, b) => (Number(b.priceBDT) || 0) - (Number(a.priceBDT) || 0)
      );
    }
    return list;
  }, [products, productSearch, productFilter]);

  const usdRate = Number(draft.usdRate) > 0 ? Number(draft.usdRate) : 120;

  const switchTab = (next, filter = 'all') => {
    setTab(next);
    if (next === 'products') setProductFilter(filter);
    setEditingId(null);
    setError('');
    setNotice('');
  };

  const resetProductForm = () => {
    setForm(EMPTY_PRODUCT);
    setEditingId(null);
    setShowMoreOptions(false);
    setError('');
  };

  const startEditProduct = (p) => {
    setTab('products');
    setEditingId(p.id);
    const mainVol = String(p.volume || '30 ml').trim();
    const extraVariants = Array.isArray(p.variants)
      ? p.variants
          .filter(
            (v) =>
              v?.volume &&
              v.volume.trim().toLowerCase() !== mainVol.toLowerCase()
          )
          .map((v) => ({
            volume: v.volume || '',
            priceBDT: String(v.priceBDT ?? ''),
          }))
      : [];

    setForm({
      code: p.code || '',
      brand: p.brand || '',
      name: p.name || '',
      category: p.category || 'Serum',
      volume: mainVol,
      priceBDT: String(p.priceBDT ?? ''),
      comparePriceBDT: p.comparePriceBDT ? String(p.comparePriceBDT) : '',
      status: p.status || 'In Stock',
      isNew: Boolean(p.isNew),
      isFeatured: Boolean(p.isFeatured),
      keyActive: p.keyActive || '',
      description: p.description || '',
      image: p.image || '',
      variants: extraVariants,
    });
    setShowMoreOptions(
      Boolean(
        p.comparePriceBDT ||
          extraVariants.length > 0 ||
          p.description ||
          p.keyActive ||
          p.isNew ||
          p.isFeatured ||
          (p.status && p.status !== 'In Stock')
      )
    );
    setError('');
    setNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const duplicateProduct = async (p) => {
    setError('');
    setNotice('');
    try {
      await onCreateProduct({
        ...p,
        code: `${p.code || 'EV'}-COPY`,
        name: `${p.name} (Copy)`,
      });
      setNotice(`Duplicated "${p.name}".`);
    } catch (err) {
      setError(err.message || 'Could not duplicate product');
    }
  };

  const cycleStock = async (p) => {
    const nextStatus =
      p.status === 'In Stock'
        ? 'Low Stock'
        : p.status === 'Low Stock'
        ? 'Out of Stock'
        : 'In Stock';
    try {
      await onUpdateProduct(p.id, { ...p, status: nextStatus });
      setNotice(`"${p.name}" → ${nextStatus}`);
    } catch (err) {
      setError(err.message || 'Could not update stock');
    }
  };

  const markInStock = async (p) => {
    setRestockingId(p.id);
    setError('');
    try {
      await onUpdateProduct(p.id, { ...p, status: 'In Stock' });
      setNotice(`"${p.name}" marked In Stock.`);
    } catch (err) {
      setError(err.message || 'Could not update stock.');
    } finally {
      setRestockingId(null);
    }
  };

  const startInlinePriceEdit = (p) => {
    setEditingPriceId(p.id);
    setEditingPriceVal(String(p.priceBDT ?? ''));
    setError('');
  };

  const cancelInlinePriceEdit = () => {
    setEditingPriceId(null);
    setEditingPriceVal('');
  };

  const saveInlinePriceEdit = async (p) => {
    const num = Number(editingPriceVal);
    if (!Number.isFinite(num) || num <= 0) {
      setError('Enter a valid price greater than 0.');
      return;
    }
    if (num === Number(p.priceBDT)) {
      cancelInlinePriceEdit();
      return;
    }
    const mainVol = String(p.volume || '').trim().toLowerCase();
    const updatedVariants = Array.isArray(p.variants)
      ? p.variants.map((v) =>
          v?.volume && v.volume.trim().toLowerCase() === mainVol
            ? {
                ...v,
                priceBDT: num,
                priceUSD: Number((num / usdRate).toFixed(2)),
              }
            : v
        )
      : [];
    setSavingPriceId(p.id);
    setError('');
    try {
      await onUpdateProduct(p.id, {
        ...p,
        priceBDT: num,
        priceUSD: Number((num / usdRate).toFixed(2)),
        variants: updatedVariants,
      });
      setNotice(`Updated price for "${p.name}" to ৳${num.toLocaleString()}.`);
      cancelInlinePriceEdit();
    } catch (err) {
      setError(err.message || 'Could not update price.');
    } finally {
      setSavingPriceId(null);
    }
  };

  const toggleFeatured = async (p) => {
    try {
      await onUpdateProduct(p.id, { ...p, isFeatured: !p.isFeatured });
      setNotice(
        !p.isFeatured
          ? `"${p.name}" marked as Featured.`
          : `"${p.name}" removed from Featured.`
      );
    } catch (err) {
      setError(err.message || 'Could not update featured state');
    }
  };

  const moveProduct = async (productId, direction) => {
    const idx = products.findIndex((p) => p.id === productId);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= products.length) return;
    const next = [...products];
    const [moved] = next.splice(idx, 1);
    next.splice(swapIdx, 0, moved);
    const normalized = next.map((item, i) => ({ ...item, sortOrder: i + 1 }));
    try {
      await onReorderProducts(normalized);
    } catch (err) {
      setError(err.message || 'Could not reorder products');
    }
  };

  const submitProduct = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!form.name.trim() || !form.brand.trim() || !form.priceBDT) {
      setError('Name, brand, and price are required.');
      return;
    }

    const priceBDT = Number(form.priceBDT);
    const priceUSD = Number((priceBDT / usdRate).toFixed(2));
    const compareRaw = form.comparePriceBDT ? Number(form.comparePriceBDT) : null;
    const comparePriceBDT =
      compareRaw && compareRaw > priceBDT ? compareRaw : null;

    const mainVolume = form.volume.trim() || '30 ml';
    const mainVariant = {
      volume: mainVolume,
      priceBDT,
      priceUSD,
    };

    const seenVolumes = new Set([mainVolume.toLowerCase()]);
    const extraVariants = [];
    for (const v of form.variants) {
      const vol = String(v.volume || '').trim();
      const pBDT = Number(v.priceBDT);
      if (!vol || !pBDT || pBDT <= 0) continue;
      if (seenVolumes.has(vol.toLowerCase())) continue;
      seenVolumes.add(vol.toLowerCase());
      extraVariants.push({
        volume: vol,
        priceBDT: pBDT,
        priceUSD: Number((pBDT / usdRate).toFixed(2)),
      });
    }

    const allVariants = [mainVariant, ...extraVariants];

    const payload = {
      code:
        form.code.trim() ||
        `EV-${String(products.length + 1).padStart(3, '0')}`,
      brand: form.brand.trim(),
      name: form.name.trim(),
      category: form.category,
      volume: mainVolume,
      priceBDT,
      comparePriceBDT,
      priceUSD,
      status: form.status,
      isNew: Boolean(form.isNew),
      isFeatured: Boolean(form.isFeatured),
      sortOrder: editingId
        ? products.find((p) => p.id === editingId)?.sortOrder || 0
        : 0,
      keyActive: form.keyActive.trim(),
      routine: 'AM / PM',
      skinTypes: [],
      description: form.description.trim(),
      image: form.image.trim(),
      variants: allVariants,
    };

    setSaving(true);
    try {
      if (editingId) {
        await onUpdateProduct(editingId, payload);
        setNotice('Product updated.');
      } else {
        await onCreateProduct(payload);
        setNotice('Product added.');
      }
      resetProductForm();
    } catch (err) {
      setError(err.message || 'Could not save product');
    } finally {
      setSaving(false);
    }
  };

  const resetComboForm = () => {
    setComboForm(EMPTY_COMBO);
    setEditingId(null);
    setError('');
  };

  const startEditCombo = (c) => {
    setTab('combos');
    setEditingId(c.id);
    setComboForm({
      name: c.name || '',
      tag: c.tag || '',
      itemsText: Array.isArray(c.items) ? c.items.join('\n') : '',
      priceBDT: String(c.priceBDT ?? ''),
      comparePriceBDT: c.comparePriceBDT ? String(c.comparePriceBDT) : '',
      description: c.description || '',
      image: c.image || '',
      inStock: c.inStock !== false,
    });
    setError('');
    setNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submitCombo = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!comboForm.name.trim() || !comboForm.priceBDT) {
      setError('Combo name and price are required.');
      return;
    }

    const payload = {
      name: comboForm.name.trim(),
      tag: comboForm.tag.trim(),
      items: comboForm.itemsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      priceBDT: Number(comboForm.priceBDT),
      comparePriceBDT: Number(comboForm.comparePriceBDT) || 0,
      description: comboForm.description.trim(),
      image: comboForm.image.trim(),
      inStock: comboForm.inStock,
    };

    setSaving(true);
    try {
      if (editingId) {
        await onUpdateCombo(editingId, payload);
        setNotice('Combo updated.');
      } else {
        await onCreateCombo(payload);
        setNotice('Combo added.');
      }
      resetComboForm();
    } catch (err) {
      setError(err.message || 'Could not save combo');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    setError('');
    setNotice('');
    try {
      if (confirmDelete.type === 'combo') {
        await onDeleteCombo(confirmDelete.id);
        setNotice(`Deleted combo "${confirmDelete.name}".`);
      } else {
        await onDeleteProduct(confirmDelete.id);
        setNotice(`Deleted "${confirmDelete.name}".`);
      }
      if (editingId === confirmDelete.id) {
        if (confirmDelete.type === 'combo') resetComboForm();
        else resetProductForm();
      }
      setConfirmDelete(null);
    } catch (err) {
      setError(err.message || 'Could not delete item.');
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveDraft = async (e) => {
    e?.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);
    try {
      await onSaveSettings({
        ...draft,
        whatsappNumber: String(draft.whatsappNumber || '').replace(/[^\d]/g, ''),
        usdRate: Number(draft.usdRate) > 0 ? Number(draft.usdRate) : 120,
      });
      setNotice('Settings saved and applied live.');
    } catch (err) {
      setError(err.message || 'Could not save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleResetAppearance = async () => {
    const reset = {
      ...DEFAULT_SITE_SETTINGS,
      whatsappNumber: draft.whatsappNumber,
      messengerHandle: draft.messengerHandle,
      orderMessageTemplate: draft.orderMessageTemplate,
      phoneDisplay: draft.phoneDisplay,
      email: draft.email,
      facebookUrl: draft.facebookUrl,
      instagramUrl: draft.instagramUrl,
      tiktokUrl: draft.tiktokUrl,
      youtubeUrl: draft.youtubeUrl,
    };
    setDraft(reset);
    setSaving(true);
    setError('');
    try {
      await onSaveSettings(reset);
      setNotice('Header, banner, body, and footer reset to defaults.');
    } catch (err) {
      setError(err.message || 'Reset failed');
    } finally {
      setSaving(false);
    }
  };

  const previewWa = buildWhatsAppUrl(
    draft,
    `Hi ${draft.siteName || 'Evoria'}, testing my WhatsApp order link.`
  );
  const previewMsgr = draft.messengerHandle?.trim()
    ? buildMessengerUrl(draft)
    : '';

  const handleUnlock = async (e) => {
    e.preventDefault();
    setPinError('');
    if (!pinInput.trim()) {
      setPinError('Enter your admin password.');
      return;
    }
    setCheckingPin(true);
    try {
      const ok = await verifyAdminPin(pinInput.trim());
      if (ok) {
        try {
          sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
        } catch {
          // ignore storage errors
        }
        setUnlocked(true);
        setPinInput('');
      } else {
        setPinError('Incorrect password.');
      }
    } catch (err) {
      setPinError(err.message || 'Could not verify password.');
    } finally {
      setCheckingPin(false);
    }
  };

  const handleEmailSignIn = async (e) => {
    e.preventDefault();
    setPinError('');
    if (!authEmail.trim() || !authPassword) {
      setPinError('Enter your email and password.');
      return;
    }
    setCheckingPin(true);
    try {
      const session = await signInSupabaseAdmin(authEmail, authPassword);
      setSupabaseSession(session);
      setUnlocked(true);
      setAuthPassword('');
    } catch (err) {
      setPinError(err.message || 'Invalid email or password.');
    } finally {
      setCheckingPin(false);
    }
  };

  const handleLock = () => {
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // ignore
    }
    if (supabaseSession) {
      signOutSupabaseAdmin().catch(() => {});
      setSupabaseSession(null);
    }
    setUnlocked(false);
    setPinInput('');
    setAuthPassword('');
    setPinError('');
  };

  if (!unlocked) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-[#f7f5f2] dark:bg-[#0c0c0c]">
        <div className="w-full max-w-sm rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] p-6 sm:p-7">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-black tracking-tight text-neutral-900 dark:text-white leading-none">
                {settings.siteName || 'Evoria'}
              </h1>
              <p className="text-xs text-neutral-500 mt-1">
                {authMode === 'email' ? 'Supabase admin sign in' : 'Admin access'}
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg border border-[#e5e0d8] dark:border-neutral-800 flex items-center justify-center text-neutral-500">
              <Lock className="w-4 h-4" />
            </div>
          </div>

          {authMode === 'email' ? (
            <form onSubmit={handleEmailSignIn} className="space-y-3">
              <input
                type="email"
                value={authEmail}
                onChange={(e) => {
                  setAuthEmail(e.target.value);
                  if (pinError) setPinError('');
                }}
                placeholder="Admin email"
                autoComplete="email"
                autoFocus
                className="input-field"
              />
              <div className="relative">
                <input
                  type={showPin ? 'text' : 'password'}
                  value={authPassword}
                  onChange={(e) => {
                    setAuthPassword(e.target.value);
                    if (pinError) setPinError('');
                  }}
                  placeholder="Password"
                  autoComplete="current-password"
                  className="input-field pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((s) => !s)}
                  aria-label={showPin ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                >
                  {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {pinError && (
                <p className="text-xs text-red-600 dark:text-red-400">{pinError}</p>
              )}

              <button
                type="submit"
                disabled={checkingPin}
                className="btn-primary w-full"
              >
                {checkingPin ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Signing in...
                  </>
                ) : (
                  'Sign in'
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleUnlock} className="space-y-3">
              <div className="relative">
                <input
                  type={showPin ? 'text' : 'password'}
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    if (pinError) setPinError('');
                  }}
                  placeholder="Enter password"
                  autoFocus
                  className="input-field pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((s) => !s)}
                  aria-label={showPin ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                >
                  {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {pinError && (
                <p className="text-xs text-red-600 dark:text-red-400">{pinError}</p>
              )}

              <button
                type="submit"
                disabled={checkingPin}
                className="btn-primary w-full"
              >
                {checkingPin ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Checking...
                  </>
                ) : (
                  'Unlock'
                )}
              </button>
            </form>
          )}

          {isSupabaseConfigured && (
            <button
              type="button"
              onClick={() => {
                setAuthMode((m) => (m === 'pin' ? 'email' : 'pin'));
                setPinError('');
              }}
              className="mt-3 w-full text-center text-[11px] text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
            >
              {authMode === 'pin'
                ? 'Sign in with Supabase email'
                : 'Use passcode instead'}
            </button>
          )}

          <button
            type="button"
            onClick={onBackToStore}
            className="mt-4 w-full text-center text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to store
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f7f5f2] dark:bg-[#0c0c0c]">
      {/* Dedicated Admin Top Bar */}
      <header className="sticky top-0 z-40 h-16 border-b border-[#e5e0d8] dark:border-neutral-800 bg-[#f7f5f2]/95 dark:bg-[#0c0c0c]/95 backdrop-blur-sm px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToStore}
            className="text-xl sm:text-2xl font-black tracking-tight text-neutral-900 dark:text-white leading-none truncate"
          >
            {settings.siteName || 'Evoria'}{' '}
            <span className="font-normal text-neutral-400 text-base sm:text-lg">
              Admin
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={darkMode ? 'Light mode' : 'Dark mode'}
            className="h-9 w-9 rounded-lg flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:bg-[#efece6] dark:hover:bg-neutral-800/70 transition-colors"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={handleLock}
            aria-label="Lock Admin"
            className="h-9 px-3 rounded-lg border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] hover:border-[#bfb6a8] dark:hover:border-neutral-600 text-xs font-semibold text-neutral-800 dark:text-neutral-200 inline-flex items-center gap-1.5 transition-colors"
          >
            <Lock className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Lock</span>
          </button>

          <button
            type="button"
            onClick={onBackToStore}
            className="h-9 px-3.5 rounded-lg border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] hover:border-[#bfb6a8] dark:hover:border-neutral-600 text-xs font-semibold text-neutral-800 dark:text-neutral-200 inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Store</span>
          </button>
        </div>
      </header>

      {/* Main layout: Sidebar + Workspace */}
      <div className="flex-1 flex flex-col md:flex-row max-w-[1440px] w-full mx-auto">
        <aside className="md:w-56 shrink-0 border-b md:border-b-0 md:border-r border-[#e5e0d8] dark:border-neutral-800 flex md:flex-col overflow-x-auto md:overflow-y-visible scrollbar-none p-2 sm:p-3 gap-1">
          {NAV_TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => switchTab(id)}
                className={`shrink-0 flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs sm:text-sm transition-colors text-left ${
                  active
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-semibold'
                    : 'text-neutral-600 dark:text-neutral-400 hover:bg-[#efece6] dark:hover:bg-neutral-800/70'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
                {id === 'products' && (
                  <span className="ml-auto text-[11px] opacity-60 hidden md:inline">
                    {products.length}
                  </span>
                )}
                {id === 'combos' && (
                  <span className="ml-auto text-[11px] opacity-60 hidden md:inline">
                    {combos.length}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        <main
          className={`flex-1 p-4 sm:p-6 lg:p-8 min-w-0 ${
            (tab === 'appearance' || tab === 'contact') && isSettingsDirty
              ? 'pb-24'
              : ''
          }`}
        >
          {error && (
            <div className="mb-5 px-3.5 py-2.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-xs font-medium text-red-700 dark:text-red-400">
              {error}
            </div>
          )}
          {notice && (
            <div className="mb-5 px-3.5 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {notice}
            </div>
          )}

          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6 max-w-5xl">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white">
                  Overview
                </h1>
                <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
                  Manage products, combos, ordering links, and storefront layout.
                </p>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {[
                  {
                    label: 'Products',
                    value: products.length,
                    onClick: () => switchTab('products', 'all'),
                  },
                  {
                    label: 'Combo Sets',
                    value: combos.length,
                    onClick: () => switchTab('combos'),
                  },
                  {
                    label: 'On Offer',
                    value: stats.offers,
                    onClick: () => switchTab('products', 'offers'),
                  },
                  {
                    label: 'New Launches',
                    value: stats.newCount,
                    onClick: () => switchTab('products', 'new'),
                  },
                  {
                    label: 'Low / Sold Out',
                    value: `${stats.lowStock} / ${stats.soldOut}`,
                    onClick: () => switchTab('products', 'stock'),
                  },
                  {
                    label: 'Avg. Price',
                    value: formatMoney(stats.avg, currency),
                    onClick: () => switchTab('products', 'price'),
                  },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={item.onClick}
                    className="group text-left p-4 sm:p-5 rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] hover:border-[#bfb6a8] dark:hover:border-neutral-600 hover:bg-[#efece6]/60 dark:hover:bg-[#1a1a1a] transition-all cursor-pointer active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-neutral-500">{item.label}</p>
                      <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                    </div>
                    <p className="text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-white mt-1.5 tabular-nums">
                      {item.value}
                    </p>
                  </button>
                ))}
              </div>

              {stockAlerts.length > 0 && (
                <div className="p-5 rounded-xl border border-amber-200/80 dark:border-amber-900/60 bg-[#fcfbf9] dark:bg-[#141414]">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                      <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
                        Low / Sold Out ({stockAlerts.length})
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => switchTab('products', 'stock')}
                      className="text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
                    >
                      View all
                    </button>
                  </div>

                  <div className="divide-y divide-[#e5e0d8] dark:divide-neutral-800">
                    {stockAlerts.map((p) => (
                      <div
                        key={p.id}
                        className="py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {p.image ? (
                            <img
                              src={p.image}
                              alt={p.name}
                              className="w-9 h-10 rounded object-cover bg-[#efece6] dark:bg-[#1e1e1e] shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-10 rounded bg-[#efece6] dark:bg-[#1e1e1e] shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
                              {p.name}
                            </p>
                            <p className="text-[11px] text-neutral-500 flex items-center gap-1.5 flex-wrap">
                              <span>
                                {p.brand} · {p.volume}
                              </span>
                              <span
                                className={`font-semibold ${
                                  p.status === 'Out of Stock'
                                    ? 'text-red-600 dark:text-red-400'
                                    : 'text-amber-600 dark:text-amber-400'
                                }`}
                              >
                                {p.status}
                              </span>
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={restockingId === p.id}
                          onClick={() => markInStock(p)}
                          className="btn-secondary py-1.5 px-3 text-xs shrink-0 whitespace-nowrap"
                        >
                          {restockingId === p.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            'Mark In Stock'
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="p-5 rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414]">
                  <h2 className="text-sm font-semibold text-neutral-900 dark:text-white mb-3">
                    Quick Actions
                  </h2>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => switchTab('products')}
                      className="btn-primary text-xs py-2.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Product
                    </button>
                    <button
                      type="button"
                      onClick={() => switchTab('combos')}
                      className="btn-secondary text-xs py-2.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Combo
                    </button>
                    <button
                      type="button"
                      onClick={() => switchTab('contact')}
                      className="btn-secondary text-xs py-2.5"
                    >
                      WhatsApp / Messenger
                    </button>
                    <button
                      type="button"
                      onClick={() => switchTab('appearance')}
                      className="btn-secondary text-xs py-2.5"
                    >
                      Header &amp; Banner
                    </button>
                  </div>
                </div>

                <div className="p-5 rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414]">
                  <h2 className="text-sm font-semibold text-neutral-900 dark:text-white mb-1">
                    Setup Status
                  </h2>
                  <StatusRow
                    label="Supabase Database"
                    ok={isSupabaseConfigured}
                    value={isSupabaseConfigured ? 'Connected' : 'Not set'}
                    onClick={() => switchTab('tools')}
                  />
                  <StatusRow
                    label="Cloudinary Uploads"
                    ok={isCloudinaryConfigured}
                    value={isCloudinaryConfigured ? 'Ready' : 'Not set'}
                    onClick={() => switchTab('tools')}
                  />
                  <StatusRow
                    label="WhatsApp Number"
                    ok={Boolean(settings.whatsappNumber)}
                    value={
                      settings.whatsappNumber
                        ? `+${settings.whatsappNumber}`
                        : 'Set in Contact'
                    }
                    onClick={() => switchTab('contact')}
                  />
                  <StatusRow
                    label="Messenger Link"
                    ok={Boolean(settings.messengerHandle)}
                    value={
                      settings.messengerHandle
                        ? settings.messengerHandle
                        : 'Set in Contact'
                    }
                    onClick={() => switchTab('contact')}
                  />
                </div>
              </div>
            </div>
          )}

          {/* PRODUCTS */}
          {tab === 'products' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={submitProduct}
                className="xl:col-span-5 p-5 rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
                    {editingId ? 'Edit product' : 'Add product'}
                  </h2>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetProductForm}
                      className="text-xs text-neutral-500 underline"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <ImageUploader
                  label="Product Photo"
                  value={form.image}
                  onChange={(url) => setForm((prev) => ({ ...prev, image: url }))}
                  onUploadingChange={(busy) =>
                    setUploading(busy ? 'product' : '')
                  }
                  placeholder="Or paste direct image URL"
                  aspectClass="aspect-[4/3]"
                  defaultCropPreset="product"
                  fit={draft.imageFit || 'cover'}
                />

                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">
                      Product Name *
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="e.g. Niacinamide 10% Serum"
                      className="input-field"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] text-neutral-500">
                          Brand *
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowAddBrand((s) => !s)}
                          className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 underline underline-offset-2"
                        >
                          {showAddBrand ? 'Cancel' : '+ New'}
                        </button>
                      </div>
                      <CustomSelect
                        ariaLabel="Brand"
                        value={form.brand}
                        onChange={(val) => setForm({ ...form, brand: val })}
                        placeholder="Select brand"
                        options={brandList}
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] text-neutral-500">
                          Category
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowAddCategory((s) => !s)}
                          className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 underline underline-offset-2"
                        >
                          {showAddCategory ? 'Cancel' : '+ New'}
                        </button>
                      </div>
                      <CustomSelect
                        ariaLabel="Category"
                        value={form.category}
                        onChange={(val) => setForm({ ...form, category: val })}
                        options={categoryList}
                      />
                    </div>
                  </div>

                  {showAddBrand && (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newBrandName}
                        onChange={(e) => setNewBrandName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddBrand(newBrandName, true);
                          }
                        }}
                        placeholder="New brand (e.g. La Roche-Posay)"
                        autoFocus
                        className="input-field py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleAddBrand(newBrandName, true)}
                        className="btn-primary py-1.5 px-3 text-xs shrink-0"
                      >
                        Add
                      </button>
                    </div>
                  )}

                  {showAddCategory && (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCategory(newCategoryName, true);
                          }
                        }}
                        placeholder="New category (e.g. Lip Care)"
                        autoFocus
                        className="input-field py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleAddCategory(newCategoryName, true)}
                        className="btn-primary py-1.5 px-3 text-xs shrink-0"
                      >
                        Add
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-neutral-500 mb-1">
                        Size
                      </label>
                      <input
                        type="text"
                        value={form.volume}
                        onChange={(e) =>
                          setForm({ ...form, volume: e.target.value })
                        }
                        placeholder="30 ml"
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-neutral-500 mb-1">
                        Price (৳ BDT) *
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={form.priceBDT}
                        onChange={(e) =>
                          setForm({ ...form, priceBDT: e.target.value })
                        }
                        placeholder="1350"
                        className="input-field tabular-nums"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Collapsible optional details */}
                <div className="border border-[#e5e0d8] dark:border-neutral-800 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowMoreOptions((s) => !s)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-neutral-700 dark:text-neutral-300 bg-[#f7f5f2]/70 dark:bg-[#191919] hover:bg-[#efece6] dark:hover:bg-[#202020] transition-colors"
                  >
                    <span>
                      More options
                      <span className="font-normal text-neutral-400 ml-1.5">
                        (offer, sizes, details)
                      </span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-neutral-400 transition-transform ${
                        showMoreOptions ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {showMoreOptions && (
                    <div className="p-3.5 space-y-3 border-t border-[#e5e0d8] dark:border-neutral-800">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] text-neutral-500 mb-1">
                            Old price (for offer)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={form.comparePriceBDT}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                comparePriceBDT: e.target.value,
                              })
                            }
                            placeholder="Optional"
                            className="input-field tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-neutral-500 mb-1">
                            Availability
                          </label>
                          <CustomSelect
                            ariaLabel="Availability"
                            value={form.status}
                            onChange={(val) =>
                              setForm({ ...form, status: val })
                            }
                            options={['In Stock', 'Low Stock', 'Out of Stock']}
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] text-neutral-500">
                            Extra sizes (keeps “{form.volume || 'main'}”)
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                variants: [
                                  ...prev.variants,
                                  { volume: '', priceBDT: '' },
                                ],
                              }))
                            }
                            className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 underline shrink-0"
                          >
                            + Add size
                          </button>
                        </div>
                        {form.variants.map((v, idx) => (
                          <div key={idx} className="flex gap-2">
                            <input
                              type="text"
                              value={v.volume}
                              onChange={(e) => {
                                const next = [...form.variants];
                                next[idx] = { ...next[idx], volume: e.target.value };
                                setForm({ ...form, variants: next });
                              }}
                              placeholder="60 ml"
                              className="input-field py-1.5 text-xs"
                            />
                            <input
                              type="number"
                              min="0"
                              value={v.priceBDT}
                              onChange={(e) => {
                                const next = [...form.variants];
                                next[idx] = { ...next[idx], priceBDT: e.target.value };
                                setForm({ ...form, variants: next });
                              }}
                              placeholder="Price ৳"
                              className="input-field py-1.5 text-xs tabular-nums"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setForm({
                                  ...form,
                                  variants: form.variants.filter((_, i) => i !== idx),
                                })
                              }
                              aria-label="Remove size"
                              className="px-2 text-neutral-400 hover:text-red-500"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>

                      <textarea
                        rows={2}
                        value={form.description}
                        onChange={(e) =>
                          setForm({ ...form, description: e.target.value })
                        }
                        placeholder="Short description (optional)"
                        className="input-field resize-none text-xs"
                      />

                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          value={form.keyActive}
                          onChange={(e) =>
                            setForm({ ...form, keyActive: e.target.value })
                          }
                          placeholder="Key ingredient"
                          className="input-field text-xs py-1.5"
                        />
                        <input
                          type="text"
                          value={form.code}
                          onChange={(e) =>
                            setForm({ ...form, code: e.target.value })
                          }
                          placeholder="SKU (auto)"
                          className="input-field text-xs py-1.5"
                        />
                      </div>

                      <div className="divide-y divide-[#e5e0d8]/70 dark:divide-neutral-800/70">
                        <ToggleRow
                          label="Mark as New"
                          checked={form.isNew}
                          onChange={(val) => setForm({ ...form, isNew: val })}
                        />
                        <ToggleRow
                          label="Featured (show first)"
                          checked={form.isFeatured}
                          onChange={(val) => setForm({ ...form, isFeatured: val })}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={saving || Boolean(uploading)}
                  className="btn-primary w-full"
                >
                  {saving
                    ? 'Saving...'
                    : editingId
                    ? 'Save changes'
                    : 'Add product'}
                </button>
              </form>

              <div className="xl:col-span-7 flex flex-col min-w-0">
                <div className="relative mb-2.5">
                  <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Filter products..."
                    className="input-field pl-9 py-2 text-xs"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none mb-3">
                  {[
                    { id: 'all', label: `All (${products.length})` },
                    { id: 'offers', label: `On Offer (${stats.offers})` },
                    { id: 'new', label: `New (${stats.newCount})` },
                    {
                      id: 'stock',
                      label: `Low / Sold Out (${stats.lowStock + stats.soldOut})`,
                    },
                    { id: 'price', label: 'By Price' },
                  ].map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setProductFilter(chip.id)}
                      className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] border transition-colors ${
                        productFilter === chip.id
                          ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-900 dark:border-white font-semibold'
                          : 'border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] text-neutral-500 hover:border-[#bfb6a8] dark:hover:border-neutral-600'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                <div className="rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] divide-y divide-[#e5e0d8] dark:divide-neutral-800 px-3 sm:px-4">
                  {filteredList.map((p, rowIdx) => {
                    const discount = getDiscountPercent(p);
                    const canReorder = !productSearch.trim() && productFilter === 'all';
                    return (
                      <div
                        key={p.id}
                        className="py-3 flex items-center justify-between gap-2 sm:gap-3"
                      >
                        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                          {canReorder && (
                            <div className="flex flex-col shrink-0">
                              <button
                                type="button"
                                disabled={rowIdx === 0}
                                onClick={() => moveProduct(p.id, -1)}
                                title="Move up"
                                aria-label={`Move ${p.name} up`}
                                className="p-0.5 text-neutral-400 hover:text-neutral-900 dark:hover:text-white disabled:opacity-25"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={rowIdx === filteredList.length - 1}
                                onClick={() => moveProduct(p.id, 1)}
                                title="Move down"
                                aria-label={`Move ${p.name} down`}
                                className="p-0.5 text-neutral-400 hover:text-neutral-900 dark:hover:text-white disabled:opacity-25"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                          {p.image ? (
                            <img
                              src={p.image}
                              alt=""
                              className={`w-10 h-11 rounded bg-[#efece6] dark:bg-[#1e1e1e] shrink-0 ${
                                draft.imageFit === 'contain'
                                  ? 'object-contain p-0.5'
                                  : 'object-cover'
                              }`}
                            />
                          ) : (
                            <div className="w-10 h-11 rounded bg-[#efece6] dark:bg-[#1e1e1e] shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
                              {p.name}
                            </p>
                            <div className="flex items-center gap-2 text-[11px] text-neutral-500 mt-0.5 flex-wrap">
                              <span>
                                {p.brand} · {p.volume}
                              </span>
                              <button
                                type="button"
                                onClick={() => cycleStock(p)}
                                title="Click to cycle stock status"
                                className={`font-semibold underline-offset-2 hover:underline ${
                                  p.status === 'In Stock'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : p.status === 'Low Stock'
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-neutral-400'
                                }`}
                              >
                                {p.status}
                              </button>
                              {discount > 0 && <span>-{discount}%</span>}
                              {p.isNew && <span>New</span>}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                          {editingPriceId === p.id ? (
                            <div className="flex items-center gap-1 mr-1">
                              <div className="relative flex items-center">
                                <span className="absolute left-2 text-[11px] text-neutral-400 pointer-events-none">
                                  ৳
                                </span>
                                <input
                                  type="number"
                                  min="1"
                                  step="1"
                                  autoFocus
                                  value={editingPriceVal}
                                  onChange={(e) =>
                                    setEditingPriceVal(e.target.value)
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      saveInlinePriceEdit(p);
                                    } else if (e.key === 'Escape') {
                                      e.preventDefault();
                                      cancelInlinePriceEdit();
                                    }
                                  }}
                                  aria-label={`New price for ${p.name}`}
                                  className="w-24 h-7 pl-5 pr-1.5 text-xs font-semibold tabular-nums rounded border border-neutral-400 dark:border-neutral-600 bg-white dark:bg-[#1a1a1a] text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-900 dark:focus:border-white"
                                />
                              </div>
                              <button
                                type="button"
                                disabled={savingPriceId === p.id}
                                onClick={() => saveInlinePriceEdit(p)}
                                aria-label="Save price"
                                className="w-7 h-7 rounded flex items-center justify-center bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 hover:opacity-90 disabled:opacity-50"
                              >
                                {savingPriceId === p.id ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Check className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={cancelInlinePriceEdit}
                                aria-label="Cancel price edit"
                                className="w-7 h-7 rounded flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-[#efece6] dark:hover:bg-neutral-800"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startInlinePriceEdit(p)}
                              title="Click to edit price"
                              aria-label={`Edit price for ${p.name}`}
                              className="hidden sm:inline-flex text-sm font-bold text-neutral-900 dark:text-white tabular-nums mr-1 px-1.5 py-0.5 rounded hover:bg-[#efece6] dark:hover:bg-neutral-800 hover:underline decoration-dotted underline-offset-2 transition-colors"
                            >
                              {formatPrice(p, currency)}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleFeatured(p)}
                            title={p.isFeatured ? 'Unfeature' : 'Mark as featured'}
                            aria-label={p.isFeatured ? `Unfeature ${p.name}` : `Feature ${p.name}`}
                            className={`w-7 h-7 rounded flex items-center justify-center hover:bg-[#efece6] dark:hover:bg-neutral-800 ${
                              p.isFeatured
                                ? 'text-amber-500'
                                : 'text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                            }`}
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                p.isFeatured ? 'fill-current' : ''
                              }`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateProduct(p)}
                            title="Duplicate"
                            aria-label={`Duplicate ${p.name}`}
                            className="w-7 h-7 rounded hidden sm:flex items-center justify-center text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-[#efece6] dark:hover:bg-neutral-800"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditProduct(p)}
                            aria-label={`Edit ${p.name}`}
                            className="w-7 h-7 rounded flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-[#efece6] dark:hover:bg-neutral-800"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                type: 'product',
                                id: p.id,
                                name: p.name,
                              })
                            }
                            aria-label={`Delete ${p.name}`}
                            className="w-7 h-7 rounded flex items-center justify-center text-neutral-500 hover:text-red-500 hover:bg-[#efece6] dark:hover:bg-neutral-800"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* COMBOS */}
          {tab === 'combos' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={submitCombo}
                className="xl:col-span-5 p-5 rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
                    {editingId ? 'Edit combo' : 'Add combo'}
                  </h2>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetComboForm}
                      className="text-xs text-neutral-500 underline"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <ImageUploader
                  label="Combo Photo"
                  value={comboForm.image}
                  onChange={(url) =>
                    setComboForm((prev) => ({ ...prev, image: url }))
                  }
                  onUploadingChange={(busy) =>
                    setUploading(busy ? 'combo' : '')
                  }
                  placeholder="Or paste direct image URL"
                  aspectClass="aspect-[16/10]"
                  defaultCropPreset="combo"
                  fit={draft.imageFit || 'cover'}
                />

                <input
                  type="text"
                  value={comboForm.name}
                  onChange={(e) =>
                    setComboForm({ ...comboForm, name: e.target.value })
                  }
                  placeholder="Combo name *"
                  className="input-field"
                  required
                />

                <input
                  type="text"
                  value={comboForm.tag}
                  onChange={(e) =>
                    setComboForm({ ...comboForm, tag: e.target.value })
                  }
                  placeholder="Badge text (e.g. Save ৳500)"
                  className="input-field"
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">
                      Combo Price (BDT) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={comboForm.priceBDT}
                      onChange={(e) =>
                        setComboForm({ ...comboForm, priceBDT: e.target.value })
                      }
                      className="input-field tabular-nums"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">
                      Regular Total (BDT)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={comboForm.comparePriceBDT}
                      onChange={(e) =>
                        setComboForm({
                          ...comboForm,
                          comparePriceBDT: e.target.value,
                        })
                      }
                      className="input-field tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-neutral-500 mb-1">
                    Included Products (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={comboForm.itemsText}
                    onChange={(e) =>
                      setComboForm({ ...comboForm, itemsText: e.target.value })
                    }
                    className="input-field resize-none"
                  />
                </div>

                <textarea
                  rows={2}
                  value={comboForm.description}
                  onChange={(e) =>
                    setComboForm({
                      ...comboForm,
                      description: e.target.value,
                    })
                  }
                  placeholder="Short note (optional)"
                  className="input-field resize-none"
                />

                <ToggleRow
                  label="In Stock"
                  checked={comboForm.inStock}
                  onChange={(val) =>
                    setComboForm({ ...comboForm, inStock: val })
                  }
                />

                <button
                  type="submit"
                  disabled={saving || Boolean(uploading)}
                  className="btn-primary w-full"
                >
                  {saving ? 'Saving...' : editingId ? 'Save combo' : 'Add combo'}
                </button>
              </form>

              <div className="xl:col-span-7 rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] divide-y divide-[#e5e0d8] dark:divide-neutral-800 px-3 sm:px-4">
                {combos.map((c) => (
                  <div
                    key={c.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {c.image ? (
                        <img
                          src={c.image}
                          alt=""
                          className="w-14 h-10 rounded object-cover bg-[#efece6] dark:bg-[#1e1e1e] shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-10 rounded bg-[#efece6] dark:bg-[#1e1e1e] shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
                          {c.name}
                        </p>
                        <p className="text-xs text-neutral-500 truncate">
                          {c.items?.length || 0} items
                          {c.tag ? ` · ${c.tag}` : ''}
                          {c.inStock === false ? ' · Sold out' : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-sm font-bold text-neutral-900 dark:text-white tabular-nums mr-1">
                        {formatMoney(c.priceBDT, currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => startEditCombo(c)}
                        aria-label={`Edit ${c.name}`}
                        className="w-7 h-7 rounded flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-[#efece6] dark:hover:bg-neutral-800"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            type: 'combo',
                            id: c.id,
                            name: c.name,
                          })
                        }
                        aria-label={`Delete ${c.name}`}
                        className="w-7 h-7 rounded flex items-center justify-center text-neutral-500 hover:text-red-500 hover:bg-[#efece6] dark:hover:bg-neutral-800"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CATEGORIES & BRANDS */}
          {tab === 'catalog' && (
            <div className="max-w-5xl space-y-5">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white">
                  Categories &amp; Brands
                </h1>
                <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
                  Organize storefront tabs and product labels. Renaming to an existing name merges duplicates automatically.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                {/* Manage Categories */}
                <section className="p-5 rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] space-y-3">
                  <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
                    Categories ({categoryList.length})
                  </h2>
                  <p className="text-xs text-neutral-500">
                    Add, reorder, rename, or remove categories shown on storefront tabs.
                  </p>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCategory(newCategoryName, false);
                        }
                      }}
                      placeholder="New category (e.g. Lip Care)"
                      className="input-field"
                    />
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleAddCategory(newCategoryName, false)}
                      className="btn-secondary shrink-0 px-4 text-xs"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>

                  <div className="divide-y divide-[#e5e0d8] dark:divide-neutral-800 border-t border-[#e5e0d8] dark:border-neutral-800">
                    {categoryList.map((cat, idx) => {
                      const count = categoryCounts[cat.toLowerCase()] || 0;
                      const isEditing = editingCat === cat;
                      const mergeTarget =
                        isEditing &&
                        editingCatVal.trim() &&
                        categoryList.find(
                          (c) =>
                            c.toLowerCase() ===
                              editingCatVal.trim().toLowerCase() &&
                            c.toLowerCase() !== cat.toLowerCase()
                        );
                      return (
                        <div key={cat} className="py-2 text-sm">
                          {isEditing ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  autoFocus
                                  value={editingCatVal}
                                  onChange={(e) =>
                                    setEditingCatVal(e.target.value)
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleRenameCategory(cat);
                                    } else if (e.key === 'Escape') {
                                      e.preventDefault();
                                      setEditingCat(null);
                                      setEditingCatVal('');
                                    }
                                  }}
                                  className="input-field py-1.5 text-sm"
                                />
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => handleRenameCategory(cat)}
                                  aria-label={`Save ${cat}`}
                                  className="w-8 h-8 rounded-lg flex items-center justify-center bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 shrink-0 hover:opacity-90"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCat(null);
                                    setEditingCatVal('');
                                  }}
                                  aria-label="Cancel rename"
                                  className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-500 hover:bg-[#efece6] dark:hover:bg-neutral-800 shrink-0"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              {mergeTarget && (
                                <p className="text-[11px] text-amber-600 dark:text-amber-400">
                                  Will merge {count} product
                                  {count === 1 ? '' : 's'} into &ldquo;
                                  {mergeTarget}&rdquo;
                                </p>
                              )}
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="flex flex-col shrink-0">
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => handleMoveCategory(idx, -1)}
                                    aria-label={`Move ${cat} up`}
                                    className="p-0.5 text-neutral-400 hover:text-neutral-900 dark:hover:text-white disabled:opacity-25"
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === categoryList.length - 1}
                                    onClick={() => handleMoveCategory(idx, 1)}
                                    aria-label={`Move ${cat} down`}
                                    className="p-0.5 text-neutral-400 hover:text-neutral-900 dark:hover:text-white disabled:opacity-25"
                                  >
                                    <ArrowDown className="w-3 h-3" />
                                  </button>
                                </div>
                                <span className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
                                  {cat}
                                </span>
                                <span className="text-xs text-neutral-400 tabular-nums">
                                  {count}
                                </span>
                              </div>
                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCat(cat);
                                    setEditingCatVal(cat);
                                    setError('');
                                  }}
                                  title="Rename or merge"
                                  aria-label={`Rename ${cat}`}
                                  className="w-7 h-7 rounded flex items-center justify-center text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-[#efece6] dark:hover:bg-neutral-800 transition-colors"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCategory(cat)}
                                  title={
                                    count > 0
                                      ? `Used by ${count} product(s) — rename to merge`
                                      : `Delete ${cat}`
                                  }
                                  aria-label={`Delete ${cat}`}
                                  className={`w-7 h-7 rounded flex items-center justify-center transition-colors ${
                                    count > 0
                                      ? 'text-neutral-300 dark:text-neutral-700 cursor-not-allowed'
                                      : 'text-neutral-400 hover:text-red-500 hover:bg-[#efece6] dark:hover:bg-neutral-800'
                                  }`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Manage Brands */}
                <section className="p-5 rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] space-y-3">
                  <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
                    Brands ({brandList.length})
                  </h2>
                  <p className="text-xs text-neutral-500">
                    Add, rename, merge, or remove brands shown in product dropdowns.
                  </p>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newBrandName}
                      onChange={(e) => setNewBrandName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddBrand(newBrandName, false);
                        }
                      }}
                      placeholder="New brand (e.g. La Roche-Posay)"
                      className="input-field"
                    />
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleAddBrand(newBrandName, false)}
                      className="btn-secondary shrink-0 px-4 text-xs"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>

                  <div className="divide-y divide-[#e5e0d8] dark:divide-neutral-800 border-t border-[#e5e0d8] dark:border-neutral-800">
                    {brandList.map((brand) => {
                      const count = brandCounts[brand.toLowerCase()] || 0;
                      const isEditing = editingBrand === brand;
                      const mergeTarget =
                        isEditing &&
                        editingBrandVal.trim() &&
                        brandList.find(
                          (b) =>
                            b.toLowerCase() ===
                              editingBrandVal.trim().toLowerCase() &&
                            b.toLowerCase() !== brand.toLowerCase()
                        );
                      return (
                        <div key={brand} className="py-2 text-sm">
                          {isEditing ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  autoFocus
                                  value={editingBrandVal}
                                  onChange={(e) =>
                                    setEditingBrandVal(e.target.value)
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleRenameBrand(brand);
                                    } else if (e.key === 'Escape') {
                                      e.preventDefault();
                                      setEditingBrand(null);
                                      setEditingBrandVal('');
                                    }
                                  }}
                                  className="input-field py-1.5 text-sm"
                                />
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => handleRenameBrand(brand)}
                                  aria-label={`Save ${brand}`}
                                  className="w-8 h-8 rounded-lg flex items-center justify-center bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 shrink-0 hover:opacity-90"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingBrand(null);
                                    setEditingBrandVal('');
                                  }}
                                  aria-label="Cancel rename"
                                  className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-500 hover:bg-[#efece6] dark:hover:bg-neutral-800 shrink-0"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              {mergeTarget && (
                                <p className="text-[11px] text-amber-600 dark:text-amber-400">
                                  Will merge {count} product
                                  {count === 1 ? '' : 's'} into &ldquo;
                                  {mergeTarget}&rdquo;
                                </p>
                              )}
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
                                  {brand}
                                </span>
                                <span className="text-xs text-neutral-400 tabular-nums">
                                  {count}
                                </span>
                              </div>
                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingBrand(brand);
                                    setEditingBrandVal(brand);
                                    setError('');
                                  }}
                                  title="Rename or merge"
                                  aria-label={`Rename ${brand}`}
                                  className="w-7 h-7 rounded flex items-center justify-center text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-[#efece6] dark:hover:bg-neutral-800 transition-colors"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteBrand(brand)}
                                  title={
                                    count > 0
                                      ? `Used by ${count} product(s) — rename to merge`
                                      : `Delete ${brand}`
                                  }
                                  aria-label={`Delete ${brand}`}
                                  className={`w-7 h-7 rounded flex items-center justify-center transition-colors ${
                                    count > 0
                                      ? 'text-neutral-300 dark:text-neutral-700 cursor-not-allowed'
                                      : 'text-neutral-400 hover:text-red-500 hover:bg-[#efece6] dark:hover:bg-neutral-800'
                                  }`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* CONTACT & ORDERING */}
          {tab === 'contact' && (
            <form onSubmit={handleSaveDraft} className="max-w-2xl space-y-5">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white">
                  Contact &amp; Ordering
                </h1>
                <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
                  Set where WhatsApp, Messenger, and footer social links redirect.
                </p>
              </div>

              <div className="p-5 rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    WhatsApp Number (with country code, digits only)
                  </label>
                  <input
                    type="text"
                    value={draft.whatsappNumber}
                    onChange={(e) =>
                      setDraft({ ...draft, whatsappNumber: e.target.value })
                    }
                    placeholder="8801712345678"
                    className="input-field font-mono"
                  />
                  <a
                    href={previewWa}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-neutral-500 hover:text-neutral-900 dark:hover:text-white mt-1.5"
                  >
                    Test WhatsApp link <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    Messenger Username or Page Link
                  </label>
                  <input
                    type="text"
                    value={draft.messengerHandle}
                    onChange={(e) =>
                      setDraft({ ...draft, messengerHandle: e.target.value })
                    }
                    placeholder="evoriaskincare  or  https://m.me/evoriaskincare"
                    className="input-field"
                  />
                  {previewMsgr ? (
                    <a
                      href={previewMsgr}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-neutral-500 hover:text-neutral-900 dark:hover:text-white mt-1.5"
                    >
                      Test: {previewMsgr} <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <p className="text-[11px] text-neutral-400 mt-1">
                      Enter your page username so customers go straight to your inbox.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    Default Order Message
                  </label>
                  <textarea
                    rows={2}
                    value={draft.orderMessageTemplate}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        orderMessageTemplate: e.target.value,
                      })
                    }
                    className="input-field resize-none text-xs"
                  />
                  <p className="text-[11px] text-neutral-400 mt-1">
                    Placeholders: <code>{'{site}'}</code>, <code>{'{name}'}</code>,{' '}
                    <code>{'{size}'}</code>, <code>{'{price}'}</code>,{' '}
                    <code>{'{brand}'}</code>, <code>{'{code}'}</code>
                  </p>
                </div>
              </div>

              <div className="p-5 rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-neutral-500 mb-1">
                    Display Phone (Footer)
                  </label>
                  <input
                    type="text"
                    value={draft.phoneDisplay}
                    onChange={(e) =>
                      setDraft({ ...draft, phoneDisplay: e.target.value })
                    }
                    placeholder="+880 1712-345678"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-neutral-500 mb-1">
                    Contact Email
                  </label>
                  <input
                    type="email"
                    value={draft.email}
                    onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                    placeholder="hello@evoria.shop"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-neutral-500 mb-1">
                    Facebook Page URL
                  </label>
                  <input
                    type="url"
                    value={draft.facebookUrl}
                    onChange={(e) =>
                      setDraft({ ...draft, facebookUrl: e.target.value })
                    }
                    placeholder="https://facebook.com/..."
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-neutral-500 mb-1">
                    Instagram URL
                  </label>
                  <input
                    type="url"
                    value={draft.instagramUrl}
                    onChange={(e) =>
                      setDraft({ ...draft, instagramUrl: e.target.value })
                    }
                    placeholder="https://instagram.com/..."
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-neutral-500 mb-1">
                    TikTok URL
                  </label>
                  <input
                    type="url"
                    value={draft.tiktokUrl}
                    onChange={(e) =>
                      setDraft({ ...draft, tiktokUrl: e.target.value })
                    }
                    placeholder="https://tiktok.com/@..."
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-neutral-500 mb-1">
                    YouTube URL
                  </label>
                  <input
                    type="url"
                    value={draft.youtubeUrl}
                    onChange={(e) =>
                      setDraft({ ...draft, youtubeUrl: e.target.value })
                    }
                    placeholder="https://youtube.com/@..."
                    className="input-field"
                  />
                </div>
              </div>

              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Saving...' : 'Save Contact Settings'}
              </button>
            </form>
          )}

          {/* APPEARANCE */}
          {tab === 'appearance' && (
            <form onSubmit={handleSaveDraft} className="max-w-2xl space-y-5">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white">
                  Appearance
                </h1>
                <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
                  Customize your header, banner, body sections, and footer.
                </p>
              </div>

              {/* Header */}
              <section className="p-5 rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] space-y-3">
                <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
                  Header
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">
                      Site / Brand Name
                    </label>
                    <input
                      type="text"
                      value={draft.siteName}
                      onChange={(e) =>
                        setDraft({ ...draft, siteName: e.target.value })
                      }
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">
                      Default Theme
                    </label>
                    <CustomSelect
                      ariaLabel="Default Theme"
                      value={draft.defaultTheme}
                      onChange={(val) =>
                        setDraft({ ...draft, defaultTheme: val })
                      }
                      options={[
                        { value: 'dark', label: 'Dark' },
                        { value: 'light', label: 'Light (Warm Neutral)' },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">
                      Default Currency
                    </label>
                    <CustomSelect
                      ariaLabel="Default Currency"
                      value={draft.defaultCurrency}
                      onChange={(val) =>
                        setDraft({ ...draft, defaultCurrency: val })
                      }
                      options={[
                        { value: 'BDT', label: '৳ BDT' },
                        { value: 'USD', label: '$ USD' },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">
                      USD Exchange Rate (1 USD = ? BDT)
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.5"
                      value={draft.usdRate}
                      onChange={(e) =>
                        setDraft({ ...draft, usdRate: e.target.value })
                      }
                      className="input-field tabular-nums"
                    />
                  </div>
                </div>

                <div className="divide-y divide-[#e5e0d8]/70 dark:divide-neutral-800/70 pt-1">
                  <ToggleRow
                    label="Announcement bar"
                    hint="Thin notice line above the header"
                    checked={draft.announcementEnabled}
                    onChange={(val) =>
                      setDraft({ ...draft, announcementEnabled: val })
                    }
                  />
                  {draft.announcementEnabled && (
                    <div className="py-2">
                      <input
                        type="text"
                        value={draft.announcementText}
                        onChange={(e) =>
                          setDraft({ ...draft, announcementText: e.target.value })
                        }
                        className="input-field"
                      />
                    </div>
                  )}
                  <ToggleRow
                    label="Show Combos nav link"
                    checked={draft.showNavCombos}
                    onChange={(val) => setDraft({ ...draft, showNavCombos: val })}
                  />
                  <ToggleRow
                    label="Show Offers nav link"
                    checked={draft.showNavOffers}
                    onChange={(val) => setDraft({ ...draft, showNavOffers: val })}
                  />
                  <ToggleRow
                    label="Show currency switcher"
                    checked={draft.showCurrencyToggle}
                    onChange={(val) =>
                      setDraft({ ...draft, showCurrencyToggle: val })
                    }
                  />
                </div>
              </section>

              {/* Body & Banner */}
              <section className="p-5 rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] space-y-3">
                <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
                  Body &amp; Banner
                </h2>

                <ToggleRow
                  label="Show top banner"
                  checked={draft.showBanner}
                  onChange={(val) => setDraft({ ...draft, showBanner: val })}
                />

                {draft.showBanner && (
                  <div className="space-y-3 pb-2">
                    <ImageUploader
                      label="Banner Image"
                      value={draft.bannerImage}
                      onChange={(url) =>
                        setDraft((prev) => ({ ...prev, bannerImage: url }))
                      }
                      onUploadingChange={(busy) =>
                        setUploading(busy ? 'banner' : '')
                      }
                      placeholder="Or paste direct image URL"
                      aspectClass="aspect-[21/9]"
                      defaultCropPreset="banner"
                      fit="cover"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={draft.bannerTitle}
                        onChange={(e) =>
                          setDraft({ ...draft, bannerTitle: e.target.value })
                        }
                        placeholder="Banner heading"
                        className="input-field"
                      />
                      <input
                        type="text"
                        value={draft.bannerSubtitle}
                        onChange={(e) =>
                          setDraft({ ...draft, bannerSubtitle: e.target.value })
                        }
                        placeholder="Banner slogan"
                        className="input-field"
                      />
                      <input
                        type="text"
                        value={draft.bannerCtaPrimary}
                        onChange={(e) =>
                          setDraft({ ...draft, bannerCtaPrimary: e.target.value })
                        }
                        placeholder="Primary button text"
                        className="input-field"
                      />
                      <input
                        type="text"
                        value={draft.bannerCtaSecondary}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            bannerCtaSecondary: e.target.value,
                          })
                        }
                        placeholder="Secondary button text"
                        className="input-field"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">
                      Combos Heading
                    </label>
                    <input
                      type="text"
                      value={draft.combosHeading}
                      onChange={(e) =>
                        setDraft({ ...draft, combosHeading: e.target.value })
                      }
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">
                      Offers Heading
                    </label>
                    <input
                      type="text"
                      value={draft.offersHeading}
                      onChange={(e) =>
                        setDraft({ ...draft, offersHeading: e.target.value })
                      }
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">
                      Default View
                    </label>
                    <CustomSelect
                      ariaLabel="Default View"
                      value={draft.defaultView}
                      onChange={(val) =>
                        setDraft({ ...draft, defaultView: val })
                      }
                      options={[
                        { value: 'grid', label: 'Grid' },
                        { value: 'list', label: 'Price List' },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">
                      Desktop Columns
                    </label>
                    <CustomSelect
                      ariaLabel="Desktop Columns"
                      value={String(draft.productsPerRow)}
                      onChange={(val) =>
                        setDraft({
                          ...draft,
                          productsPerRow: Number(val),
                        })
                      }
                      options={[
                        { value: '3', label: '3 per row' },
                        { value: '4', label: '4 per row' },
                      ]}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-neutral-500 mb-1">
                      Image Fit (all screens)
                    </label>
                    <CustomSelect
                      ariaLabel="Image Fit"
                      value={draft.imageFit || 'cover'}
                      onChange={(val) =>
                        setDraft({ ...draft, imageFit: val })
                      }
                      options={[
                        { value: 'cover', label: 'Cover — fill frame cleanly (editorial photos)' },
                        { value: 'contain', label: 'Contain — show full bottle (cutout / white bg photos)' },
                      ]}
                    />
                  </div>
                </div>

                <div className="divide-y divide-[#e5e0d8]/70 dark:divide-neutral-800/70 pt-1">
                  <ToggleRow
                    label="Show Combo Offers section"
                    checked={draft.showCombosSection}
                    onChange={(val) =>
                      setDraft({ ...draft, showCombosSection: val })
                    }
                  />
                  <ToggleRow
                    label="Show Current Offers section"
                    checked={draft.showOffersSection}
                    onChange={(val) =>
                      setDraft({ ...draft, showOffersSection: val })
                    }
                  />
                  <ToggleRow
                    label="Show Brands filter row"
                    checked={draft.showBrandFilter}
                    onChange={(val) =>
                      setDraft({ ...draft, showBrandFilter: val })
                    }
                  />
                </div>
              </section>

              {/* Delivery Charge Strip (#4) */}
              <section className="p-5 rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] space-y-3">
                <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
                  Delivery Info &amp; Charges
                </h2>

                <ToggleRow
                  label="Show delivery strip above footer"
                  hint="Also sets the delivery fee inside the Order Bag"
                  checked={draft.showDeliveryStrip}
                  onChange={(val) =>
                    setDraft({ ...draft, showDeliveryStrip: val })
                  }
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">
                      Inside Dhaka (BDT)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={draft.deliveryDhaka}
                      onChange={(e) =>
                        setDraft({ ...draft, deliveryDhaka: e.target.value })
                      }
                      className="input-field tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">
                      Outside Dhaka (BDT)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={draft.deliveryOutside}
                      onChange={(e) =>
                        setDraft({ ...draft, deliveryOutside: e.target.value })
                      }
                      className="input-field tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-neutral-500 mb-1">
                    Extra Note (e.g. Cash on Delivery)
                  </label>
                  <input
                    type="text"
                    value={draft.deliveryNote}
                    onChange={(e) =>
                      setDraft({ ...draft, deliveryNote: e.target.value })
                    }
                    className="input-field"
                  />
                </div>
              </section>

              {/* Footer */}
              <section className="p-5 rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] space-y-3">
                <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
                  Footer
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={draft.footerBrandText}
                    onChange={(e) =>
                      setDraft({ ...draft, footerBrandText: e.target.value })
                    }
                    placeholder="Footer brand name"
                    className="input-field"
                  />
                  <input
                    type="text"
                    value={draft.footerCopyright}
                    onChange={(e) =>
                      setDraft({ ...draft, footerCopyright: e.target.value })
                    }
                    placeholder="© 2026 Evoria"
                    className="input-field"
                  />
                  <input
                    type="text"
                    value={draft.footerNote}
                    onChange={(e) =>
                      setDraft({ ...draft, footerNote: e.target.value })
                    }
                    placeholder="Slogan / tagline"
                    className="input-field"
                  />
                  <input
                    type="text"
                    value={draft.footerAddress}
                    onChange={(e) =>
                      setDraft({ ...draft, footerAddress: e.target.value })
                    }
                    placeholder="Location (e.g. Dhaka, Bangladesh)"
                    className="input-field"
                  />
                </div>

                <ToggleRow
                  label="Show Print Price List link"
                  checked={draft.showPrintButton}
                  onChange={(val) =>
                    setDraft({ ...draft, showPrintButton: val })
                  }
                />
              </section>

              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Saving...' : 'Save Appearance'}
              </button>
            </form>
          )}

          {/* TOOLS */}
          {tab === 'tools' && (
            <div className="max-w-2xl space-y-5">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white">
                  Tools &amp; Backup
                </h1>
                <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
                  Export your price list, print sheets, or reset appearance defaults.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    downloadCatalogCSV(products, combos);
                    setNotice('Exported CSV price list.');
                  }}
                  className="p-4 rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] hover:border-neutral-400 text-left transition-colors"
                >
                  <Download className="w-4 h-4 text-neutral-700 dark:text-neutral-200 mb-2" />
                  <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                    Export CSV Price Sheet
                  </p>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Open in Excel or Google Sheets.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    downloadCatalogJSON(products, combos, settings);
                    setNotice('Exported full JSON backup.');
                  }}
                  className="p-4 rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] hover:border-neutral-400 text-left transition-colors"
                >
                  <Download className="w-4 h-4 text-neutral-700 dark:text-neutral-200 mb-2" />
                  <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                    Download JSON Backup
                  </p>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Products, combos, and settings.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onBackToStore();
                    setTimeout(() => window.print(), 250);
                  }}
                  className="p-4 rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] hover:border-neutral-400 text-left transition-colors"
                >
                  <Printer className="w-4 h-4 text-neutral-700 dark:text-neutral-200 mb-2" />
                  <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                    Print Price List
                  </p>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Print or save as PDF.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={handleResetAppearance}
                  disabled={saving}
                  className="p-4 rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] hover:border-neutral-400 text-left transition-colors"
                >
                  <RotateCcw className="w-4 h-4 text-neutral-700 dark:text-neutral-200 mb-2" />
                  <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                    Reset Appearance
                  </p>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Restore default header, banner &amp; footer.
                  </p>
                </button>
              </div>

              <div className="p-5 rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-neutral-700 dark:text-neutral-200 shrink-0" />
                    <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
                      Security &amp; Supabase Auth
                    </h2>
                  </div>
                  <span
                    className={`text-[11px] font-semibold ${
                      supabaseSession
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-neutral-500'
                    }`}
                  >
                    {supabaseSession ? 'Email session active' : 'Passcode active'}
                  </span>
                </div>

                {supabaseSession?.user?.email && (
                  <p className="text-xs text-neutral-600 dark:text-neutral-300">
                    Signed in as{' '}
                    <strong className="text-neutral-900 dark:text-white">
                      {supabaseSession.user.email}
                    </strong>
                    .
                  </p>
                )}

                <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  Email &amp; password sign-in is ready on the lock screen. To
                  block anonymous database writes at the API level as well:
                </p>
                <ol className="text-xs text-neutral-600 dark:text-neutral-300 space-y-1 list-decimal list-inside">
                  <li>
                    Create an admin user in{' '}
                    <strong>Supabase → Authentication → Users</strong>.
                  </li>
                  <li>
                    Run <code>supabase/auth_lockdown.sql</code> in{' '}
                    <strong>SQL Editor</strong> (keeps storefront reading open).
                  </li>
                </ol>
              </div>
            </div>
          )}

          {/* Sticky unsaved changes bar */}
          {(tab === 'appearance' || tab === 'contact') && isSettingsDirty && (
            <div className="sticky bottom-3 z-30 mt-6 max-w-2xl rounded-xl border border-[#cfc7ba] dark:border-neutral-700 bg-[#fcfbf9]/95 dark:bg-[#1a1a1a]/95 backdrop-blur-sm px-4 py-3 shadow-lg flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                <span className="text-xs sm:text-sm font-medium text-neutral-900 dark:text-white truncate">
                  Unsaved changes
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setDraft(settings);
                    setError('');
                    setNotice('');
                  }}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  Discard
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveDraft}
                  className="btn-primary py-1.5 px-3.5 text-xs"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
                    </>
                  ) : (
                    'Save changes'
                  )}
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Delete confirmation modal */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => !deleting && setConfirmDelete(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-pop w-full max-w-sm rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] p-5 shadow-2xl"
          >
            <h3 className="text-base font-bold text-neutral-900 dark:text-white">
              Delete {confirmDelete.type === 'combo' ? 'combo' : 'product'}?
            </h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-300 mt-2 leading-relaxed">
              Are you sure you want to delete{' '}
              <strong className="text-neutral-900 dark:text-white">
                {confirmDelete.name}
              </strong>
              ? This cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(null)}
                className="btn-secondary py-2 px-4 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="py-2 px-4 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors disabled:opacity-60 inline-flex items-center gap-1.5"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Deleting…
                  </>
                ) : (
                  'Delete'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
