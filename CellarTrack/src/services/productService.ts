import { supabase } from '../config/supabase';
import { Product, ProductWithStock, Barcode, StockByLocation } from '../types';

export async function fetchProducts(businessId: string): Promise<ProductWithStock[]> {
  const { data: products, error } = await supabase
    .from('products')
    .select(`
      *,
      barcodes (*),
      stock (*)
    `)
    .eq('business_id', businessId)
    .order('name');

  if (error) throw error;

  return (products || []).map((p: any) => {
    const totalQty = (p.stock || []).reduce((sum: number, s: any) => sum + Number(s.quantity), 0);
    return {
      ...p,
      total_quantity: Number(totalQty.toFixed(2)),
      total_value: Number((totalQty * p.cost_price).toFixed(2)),
      barcodes: p.barcodes || [],
    };
  });
}

export async function fetchProductWithStock(productId: string): Promise<ProductWithStock | null> {
  const { data, error } = await supabase
    .from('products')
    .select(`
      *,
      barcodes (*),
      stock (
        *,
        locations:location_id (name)
      )
    `)
    .eq('id', productId)
    .single();

  if (error) throw error;
  if (!data) return null;

  const stockByLocation: StockByLocation[] = (data.stock || []).map((s: any) => ({
    location_id: s.location_id,
    location_name: s.locations?.name || 'Unknown',
    quantity: Number(s.quantity),
  }));

  const totalQty = stockByLocation.reduce((sum, s) => sum + s.quantity, 0);

  return {
    ...data,
    total_quantity: Number(totalQty.toFixed(2)),
    total_value: Number((totalQty * data.cost_price).toFixed(2)),
    barcodes: data.barcodes || [],
    stock_by_location: stockByLocation,
  };
}

export async function createProduct(product: Omit<Product, 'id'>): Promise<Product> {
  const { data, error } = await supabase
    .from('products')
    .insert(product)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateProduct(id: string, updates: Partial<Product>): Promise<Product> {
  const { data, error } = await supabase
    .from('products')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteProduct(id: string): Promise<void> {
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw error;
}

export async function addBarcode(productId: string, barcodeValue: string): Promise<Barcode> {
  const { data, error } = await supabase
    .from('barcodes')
    .insert({ product_id: productId, barcode_value: barcodeValue })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function removeBarcode(barcodeId: string): Promise<void> {
  const { error } = await supabase.from('barcodes').delete().eq('id', barcodeId);
  if (error) throw error;
}

export async function lookupBarcode(barcodeValue: string): Promise<{ product: Product } | null> {
  const { data, error } = await supabase
    .from('barcodes')
    .select('*, product:product_id (*)')
    .eq('barcode_value', barcodeValue)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return { product: data.product };
}
