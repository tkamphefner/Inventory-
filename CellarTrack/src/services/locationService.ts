import { supabase } from '../config/supabase';
import { Location } from '../types';

export async function fetchLocations(businessId: string): Promise<Location[]> {
  const { data, error } = await supabase
    .from('locations')
    .select('*')
    .eq('business_id', businessId)
    .order('name');

  if (error) throw error;
  return data || [];
}

export async function createLocation(
  businessId: string,
  name: string,
  description?: string
): Promise<Location> {
  const { data, error } = await supabase
    .from('locations')
    .insert({ business_id: businessId, name, description })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateLocation(
  id: string,
  updates: { name?: string; description?: string }
): Promise<Location> {
  const { data, error } = await supabase
    .from('locations')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteLocation(id: string): Promise<{ error?: string }> {
  // Check if location has stock
  const { data: stockData } = await supabase
    .from('stock')
    .select('id')
    .eq('location_id', id)
    .gt('quantity', 0)
    .limit(1);

  if (stockData && stockData.length > 0) {
    return { error: 'Cannot delete a location that has stock. Remove all stock first.' };
  }

  const { error } = await supabase.from('locations').delete().eq('id', id);
  if (error) return { error: error.message };
  return {};
}
