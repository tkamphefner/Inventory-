// Supabase Edge Function: cleanup-lapsed-staff
// Runs on a cron schedule to handle lapsed subscriptions
// - Sets staff to readonly when subscription lapses
// - Deletes staff accounts unpaid for 30+ days

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

Deno.serve(async () => {
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  // Find businesses with lapsed/cancelled subscriptions
  const { data: lapsedSubs } = await supabase
    .from('subscriptions')
    .select('business_id, status, current_period_end')
    .in('status', ['lapsed', 'cancelled']);

  if (!lapsedSubs || lapsedSubs.length === 0) {
    return new Response(JSON.stringify({ message: 'No lapsed subscriptions' }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  for (const sub of lapsedSubs) {
    const periodEnd = new Date(sub.current_period_end);

    // If lapsed for more than 30 days, delete staff accounts
    if (periodEnd < thirtyDaysAgo) {
      const { data: staffToDelete } = await supabase
        .from('users')
        .select('id, email')
        .eq('business_id', sub.business_id)
        .eq('role', 'staff')
        .neq('status', 'deleted');

      if (staffToDelete && staffToDelete.length > 0) {
        // Mark as deleted
        await supabase
          .from('users')
          .update({ status: 'deleted' })
          .eq('business_id', sub.business_id)
          .eq('role', 'staff');

        // TODO: Send deletion notification emails via a mail service
      }
    } else {
      // Set staff to readonly
      await supabase
        .from('users')
        .update({ status: 'readonly' })
        .eq('business_id', sub.business_id)
        .eq('role', 'staff')
        .eq('status', 'active');

      // TODO: Send warning emails at lapse and day 25
    }
  }

  return new Response(JSON.stringify({ message: 'Cleanup complete' }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
