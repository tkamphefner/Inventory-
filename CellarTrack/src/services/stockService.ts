import { supabase } from '../config/supabase';
import { Movement, Stock } from '../types';

export async function checkIn(
  businessId: string,
  productId: string,
  locationId: string,
  quantity: number,
  userId: string,
  notes?: string
): Promise<void> {
  // Upsert stock
  const { data: existing } = await supabase
    .from('stock')
    .select('id, quantity')
    .eq('product_id', productId)
    .eq('location_id', locationId)
    .maybeSingle();

  if (existing) {
    const newQty = Number((Number(existing.quantity) + quantity).toFixed(2));
    await supabase
      .from('stock')
      .update({ quantity: newQty })
      .eq('id', existing.id);
  } else {
    await supabase
      .from('stock')
      .insert({ product_id: productId, location_id: locationId, quantity });
  }

  // Record movement
  await supabase.from('movements').insert({
    business_id: businessId,
    action_type: 'check_in',
    product_id: productId,
    to_location_id: locationId,
    quantity,
    user_id: userId,
    notes,
  });
}

export async function checkOut(
  businessId: string,
  productId: string,
  locationId: string,
  quantity: number,
  userId: string,
  notes?: string
): Promise<{ warning?: string }> {
  const { data: existing } = await supabase
    .from('stock')
    .select('id, quantity')
    .eq('product_id', productId)
    .eq('location_id', locationId)
    .maybeSingle();

  const currentQty = existing ? Number(existing.quantity) : 0;
  const newQty = Number((currentQty - quantity).toFixed(2));

  if (newQty < 0) {
    return { warning: `This will result in negative stock (${newQty}). Current stock: ${currentQty}` };
  }

  if (existing) {
    await supabase
      .from('stock')
      .update({ quantity: Math.max(0, newQty) })
      .eq('id', existing.id);
  }

  await supabase.from('movements').insert({
    business_id: businessId,
    action_type: 'check_out',
    product_id: productId,
    from_location_id: locationId,
    quantity,
    user_id: userId,
    notes,
  });

  return {};
}

export async function transfer(
  businessId: string,
  productId: string,
  fromLocationId: string,
  toLocationId: string,
  quantity: number,
  userId: string,
  notes?: string
): Promise<{ warning?: string }> {
  if (fromLocationId === toLocationId) {
    return { warning: 'Cannot transfer to the same location' };
  }

  // Check source stock
  const { data: sourceStock } = await supabase
    .from('stock')
    .select('id, quantity')
    .eq('product_id', productId)
    .eq('location_id', fromLocationId)
    .maybeSingle();

  const sourceQty = sourceStock ? Number(sourceStock.quantity) : 0;
  if (sourceQty < quantity) {
    return { warning: `Insufficient stock. Available: ${sourceQty}, Requested: ${quantity}` };
  }

  // Decrease source
  const newSourceQty = Number((sourceQty - quantity).toFixed(2));
  if (sourceStock) {
    await supabase
      .from('stock')
      .update({ quantity: newSourceQty })
      .eq('id', sourceStock.id);
  }

  // Increase destination
  const { data: destStock } = await supabase
    .from('stock')
    .select('id, quantity')
    .eq('product_id', productId)
    .eq('location_id', toLocationId)
    .maybeSingle();

  if (destStock) {
    const newDestQty = Number((Number(destStock.quantity) + quantity).toFixed(2));
    await supabase
      .from('stock')
      .update({ quantity: newDestQty })
      .eq('id', destStock.id);
  } else {
    await supabase
      .from('stock')
      .insert({ product_id: productId, location_id: toLocationId, quantity });
  }

  // Record movement
  await supabase.from('movements').insert({
    business_id: businessId,
    action_type: 'transfer',
    product_id: productId,
    from_location_id: fromLocationId,
    to_location_id: toLocationId,
    quantity,
    user_id: userId,
    notes,
  });

  return {};
}

export async function fetchMovements(businessId: string): Promise<Movement[]> {
  const { data, error } = await supabase
    .from('movements')
    .select(`
      *,
      product:product_id (name, type, category),
      from_location:from_location_id (name),
      to_location:to_location_id (name),
      user:user_id (name, email)
    `)
    .eq('business_id', businessId)
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) throw error;
  return data || [];
}

export async function getStockForLocation(
  productId: string,
  locationId: string
): Promise<number> {
  const { data } = await supabase
    .from('stock')
    .select('quantity')
    .eq('product_id', productId)
    .eq('location_id', locationId)
    .maybeSingle();

  return data ? Number(data.quantity) : 0;
}
