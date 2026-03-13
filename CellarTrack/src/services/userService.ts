import { supabase } from '../config/supabase';
import { User } from '../types';

export async function fetchUsers(businessId: string): Promise<User[]> {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('business_id', businessId)
    .neq('status', 'deleted')
    .order('role')
    .order('name');

  if (error) throw error;
  return data || [];
}

export async function inviteUser(businessId: string, email: string, invitedBy: string): Promise<void> {
  // Check if already a user
  const { data: existingUser } = await supabase
    .from('users')
    .select('id')
    .eq('business_id', businessId)
    .eq('email', email.toLowerCase())
    .maybeSingle();

  if (existingUser) {
    throw new Error('This email is already a member of your business.');
  }

  // Check for existing pending invitation
  const { data: existingInvite } = await supabase
    .from('invitations')
    .select('id')
    .eq('business_id', businessId)
    .eq('email', email.toLowerCase())
    .eq('accepted', false)
    .maybeSingle();

  if (existingInvite) {
    throw new Error('An invitation has already been sent to this email.');
  }

  const { error } = await supabase
    .from('invitations')
    .insert({
      business_id: businessId,
      email: email.toLowerCase(),
      invited_by: invitedBy,
    });

  if (error) throw error;
}

export async function removeUser(userId: string): Promise<void> {
  const { error } = await supabase
    .from('users')
    .update({ status: 'deleted' })
    .eq('id', userId);

  if (error) throw error;
}

export async function transferOwnership(
  currentAdminId: string,
  newAdminId: string
): Promise<void> {
  // Make current admin staff
  const { error: e1 } = await supabase
    .from('users')
    .update({ role: 'staff' })
    .eq('id', currentAdminId);
  if (e1) throw e1;

  // Make new user admin
  const { error: e2 } = await supabase
    .from('users')
    .update({ role: 'admin' })
    .eq('id', newAdminId);
  if (e2) throw e2;
}
