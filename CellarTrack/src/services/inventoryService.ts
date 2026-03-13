import { supabase } from '../config/supabase';
import {
  InventorySession,
  SessionLocation,
  SessionCount,
  SessionWithDetails,
  VarianceReport,
} from '../types';

export async function fetchSessions(businessId: string): Promise<SessionWithDetails[]> {
  const { data, error } = await supabase
    .from('inventory_sessions')
    .select(`
      *,
      session_locations (
        id, status, location_id
      ),
      session_counts (
        id, quantity, product_id
      )
    `)
    .eq('business_id', businessId)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data || []).map((s: any) => {
    const locs = s.session_locations || [];
    const counts = s.session_counts || [];
    return {
      ...s,
      total_items: counts.length,
      total_value: 0, // calculated when needed with product prices
      locations_count: locs.length,
      locations_completed: locs.filter((l: any) => l.status === 'complete').length,
    };
  });
}

export async function createSession(
  businessId: string,
  name: string,
  locationIds: string[]
): Promise<InventorySession> {
  // Check no in-progress session exists
  const { data: existing } = await supabase
    .from('inventory_sessions')
    .select('id')
    .eq('business_id', businessId)
    .eq('status', 'in_progress')
    .limit(1);

  if (existing && existing.length > 0) {
    throw new Error('An inventory session is already in progress. Complete it first.');
  }

  const { data: session, error } = await supabase
    .from('inventory_sessions')
    .insert({ business_id: businessId, name, status: 'in_progress' })
    .select()
    .single();

  if (error) throw error;

  // Add locations
  if (locationIds.length > 0) {
    const locInserts = locationIds.map((lid) => ({
      session_id: session.id,
      location_id: lid,
      status: 'pending' as const,
    }));
    await supabase.from('session_locations').insert(locInserts);
  }

  return session;
}

export async function fetchSessionLocations(sessionId: string): Promise<SessionLocation[]> {
  const { data, error } = await supabase
    .from('session_locations')
    .select(`
      *,
      location:location_id (*)
    `)
    .eq('session_id', sessionId);

  if (error) throw error;
  return data || [];
}

export async function addLocationToSession(
  sessionId: string,
  locationId: string
): Promise<SessionLocation> {
  const { data, error } = await supabase
    .from('session_locations')
    .insert({ session_id: sessionId, location_id: locationId, status: 'pending' })
    .select(`*, location:location_id (*)`)
    .single();

  if (error) throw error;
  return data;
}

export async function fetchSessionCounts(
  sessionId: string,
  locationId: string
): Promise<SessionCount[]> {
  const { data, error } = await supabase
    .from('session_counts')
    .select(`
      *,
      product:product_id (*)
    `)
    .eq('session_id', sessionId)
    .eq('location_id', locationId);

  if (error) throw error;
  return data || [];
}

export async function addSessionCount(
  sessionId: string,
  locationId: string,
  productId: string,
  quantity: number
): Promise<SessionCount> {
  // Check if already counted - update if so
  const { data: existing } = await supabase
    .from('session_counts')
    .select('id')
    .eq('session_id', sessionId)
    .eq('location_id', locationId)
    .eq('product_id', productId)
    .maybeSingle();

  if (existing) {
    const { data, error } = await supabase
      .from('session_counts')
      .update({ quantity })
      .eq('id', existing.id)
      .select(`*, product:product_id (*)`)
      .single();
    if (error) throw error;
    return data;
  }

  const { data, error } = await supabase
    .from('session_counts')
    .insert({ session_id: sessionId, location_id: locationId, product_id: productId, quantity })
    .select(`*, product:product_id (*)`)
    .single();

  if (error) throw error;
  return data;
}

export async function markLocationComplete(
  sessionLocationId: string
): Promise<void> {
  const { error } = await supabase
    .from('session_locations')
    .update({ status: 'complete' })
    .eq('id', sessionLocationId);

  if (error) throw error;
}

export async function completeSession(sessionId: string): Promise<void> {
  // Verify all locations are complete
  const { data: locs } = await supabase
    .from('session_locations')
    .select('status')
    .eq('session_id', sessionId);

  const allComplete = locs?.every((l: any) => l.status === 'complete');
  if (!allComplete) {
    throw new Error('All locations must be marked complete before finalizing the session.');
  }

  const { error } = await supabase
    .from('inventory_sessions')
    .update({ status: 'completed', completed_at: new Date().toISOString() })
    .eq('id', sessionId);

  if (error) throw error;
}

export async function updateCellarFromSession(sessionId: string): Promise<void> {
  const { error } = await supabase.rpc('update_cellar_from_session', {
    p_session_id: sessionId,
  });
  if (error) throw error;
}

export async function getVarianceReport(sessionId: string): Promise<VarianceReport[]> {
  // Get session counts grouped by product
  const { data: counts } = await supabase
    .from('session_counts')
    .select(`
      product_id,
      quantity,
      product:product_id (*)
    `)
    .eq('session_id', sessionId);

  if (!counts) return [];

  // Group by product
  const productTotals = new Map<string, { product: any; actual: number }>();
  for (const c of counts) {
    const existing = productTotals.get(c.product_id);
    if (existing) {
      existing.actual += Number(c.quantity);
    } else {
      productTotals.set(c.product_id, {
        product: c.product,
        actual: Number(c.quantity),
      });
    }
  }

  // Get current stock for comparison
  const productIds = Array.from(productTotals.keys());
  const { data: stockData } = await supabase
    .from('stock')
    .select('product_id, quantity')
    .in('product_id', productIds);

  const stockTotals = new Map<string, number>();
  for (const s of stockData || []) {
    const existing = stockTotals.get(s.product_id) || 0;
    stockTotals.set(s.product_id, existing + Number(s.quantity));
  }

  const report: VarianceReport[] = [];
  for (const [productId, data] of productTotals) {
    const expected = stockTotals.get(productId) || 0;
    const variance = Number((data.actual - expected).toFixed(2));
    report.push({
      product: data.product,
      expected_quantity: Number(expected.toFixed(2)),
      actual_quantity: Number(data.actual.toFixed(2)),
      variance,
      variance_value: Number((variance * (data.product?.cost_price || 0)).toFixed(2)),
    });
  }

  return report;
}
