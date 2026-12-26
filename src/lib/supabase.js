import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

function mapRowToProduct(row) {
  const variants =
    Array.isArray(row.variants) && row.variants.length
      ? row.variants
      : [
          {
            volume: row.volume,
            priceBDT: Number(row.price_bdt) || 0,
            priceUSD: Number(row.price_usd) || 0,
          },
        ];

  const comparePriceBDT =
    row.compare_price_bdt !== null && row.compare_price_bdt !== undefined
      ? Number(row.compare_price_bdt)
      : null;

  return {
    id: row.id,
    code: row.code,
    brand: row.brand,
    name: row.name,
    category: row.category,
    volume: row.volume,
    priceBDT: Number(row.price_bdt) || 0,
    comparePriceBDT:
      comparePriceBDT && comparePriceBDT > (Number(row.price_bdt) || 0)
        ? comparePriceBDT
        : null,
    priceUSD: Number(row.price_usd) || 0,
    status: row.status || 'In Stock',
    isNew: Boolean(row.is_new),
    isFeatured: Boolean(row.is_featured),
    sortOrder: Number(row.sort_order) || 0,
    keyActive: row.key_active || '',
    skinTypes: Array.isArray(row.skin_types) ? row.skin_types : [],
    routine: row.routine || 'AM / PM',
    description: row.description || '',
    image: row.image || '',
    variants,
  };
}

function mapProductToRow(product) {
  const priceBDT = Number(product.priceBDT) || 0;
  const priceUSD = Number(product.priceUSD) || Number((priceBDT / 120).toFixed(2));
  const compareRaw = product.comparePriceBDT ? Number(product.comparePriceBDT) : null;
  const comparePriceBDT = compareRaw && compareRaw > priceBDT ? compareRaw : null;

  const variants =
    Array.isArray(product.variants) && product.variants.length
      ? product.variants
      : [{ volume: product.volume || '30 ml', priceBDT, priceUSD }];

  return {
    code: product.code,
    brand: product.brand,
    name: product.name,
    category: product.category,
    volume: product.volume,
    price_bdt: priceBDT,
    compare_price_bdt: comparePriceBDT,
    price_usd: priceUSD,
    status: product.status || 'In Stock',
    is_new: Boolean(product.isNew),
    is_featured: Boolean(product.isFeatured),
    sort_order: Number(product.sortOrder) || 0,
    key_active: product.keyActive || '',
    skin_types: product.skinTypes || [],
    routine: product.routine || 'AM / PM',
    description: product.description || '',
    image: product.image || '',
    variants,
  };
}

export async function fetchSupabaseProducts() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []).map(mapRowToProduct);
}

export async function updateSupabaseProductOrder(pairs) {
  if (!supabase) throw new Error('Supabase is not configured');
  await Promise.all(
    pairs.map(({ id, sortOrder }) =>
      supabase.from('products').update({ sort_order: sortOrder }).eq('id', id)
    )
  );
}

export async function createSupabaseProduct(product) {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase
    .from('products')
    .insert([mapProductToRow(product)])
    .select()
    .single();

  if (error) throw error;
  return mapRowToProduct(data);
}

export async function updateSupabaseProduct(id, product) {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase
    .from('products')
    .update(mapProductToRow(product))
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return mapRowToProduct(data);
}

export async function deleteSupabaseProduct(id) {
  if (!supabase) throw new Error('Supabase is not configured');
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw error;
}

export async function seedSupabaseProducts(products) {
  if (!supabase) throw new Error('Supabase is not configured');
  const rows = products.map(mapProductToRow);
  const { data, error } = await supabase
    .from('products')
    .insert(rows)
    .select();

  if (error) throw error;
  return (data || []).map(mapRowToProduct);
}

function mapRowToCombo(row) {
  return {
    id: row.id,
    name: row.name,
    tag: row.tag || 'Bundle',
    items: Array.isArray(row.items) ? row.items : [],
    priceBDT: Number(row.price_bdt) || 0,
    comparePriceBDT: Number(row.compare_price_bdt) || 0,
    description: row.description || '',
    image: row.image || '',
    inStock: row.in_stock !== false,
  };
}

function mapComboToRow(combo) {
  const priceBDT = Number(combo.priceBDT) || 0;
  const comparePriceBDT = Number(combo.comparePriceBDT) || 0;
  const savings = comparePriceBDT > priceBDT ? comparePriceBDT - priceBDT : 0;

  return {
    name: combo.name,
    tag: combo.tag?.trim() || (savings > 0 ? `Save ৳${savings}` : 'Combo'),
    items: Array.isArray(combo.items) ? combo.items : [],
    price_bdt: priceBDT,
    compare_price_bdt: comparePriceBDT,
    description: combo.description || '',
    image: combo.image || '',
    in_stock: combo.inStock !== false,
  };
}

export async function fetchSupabaseCombos() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('combos')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []).map(mapRowToCombo);
}

export async function createSupabaseCombo(combo) {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase
    .from('combos')
    .insert([mapComboToRow(combo)])
    .select()
    .single();

  if (error) throw error;
  return mapRowToCombo(data);
}

export async function updateSupabaseCombo(id, combo) {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase
    .from('combos')
    .update(mapComboToRow(combo))
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return mapRowToCombo(data);
}

export async function deleteSupabaseCombo(id) {
  if (!supabase) throw new Error('Supabase is not configured');
  const { error } = await supabase.from('combos').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchSiteSettings() {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('site_settings')
    .select('config')
    .eq('id', 'default')
    .maybeSingle();

  if (error) throw error;
  return data?.config || null;
}

export async function saveSiteSettings(config) {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase
    .from('site_settings')
    .upsert(
      {
        id: 'default',
        config,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    )
    .select('config')
    .single();

  if (error) throw error;
  return data?.config || config;
}

export async function verifyAdminPin(pin) {
  if (!supabase) return false;
  const { data, error } = await supabase.rpc('verify_admin_pin', {
    pin_input: String(pin ?? ''),
  });
  if (error) throw error;
  return Boolean(data);
}

export async function renameSupabaseProductField(column, fromValue, toValue) {
  if (!supabase) throw new Error('Supabase is not configured');
  const { error } = await supabase
    .from('products')
    .update({ [column]: toValue })
    .eq(column, fromValue);
  if (error) throw error;
}

export async function signInSupabaseAdmin(email, password) {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.auth.signInWithPassword({
    email: String(email || '').trim(),
    password: String(password || ''),
  });
  if (error) throw error;
  return data.session;
}

export async function signOutSupabaseAdmin() {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function getSupabaseAdminSession() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data?.session || null;
}
