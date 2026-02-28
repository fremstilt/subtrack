// Supabase Edge Function — notify-upcoming
// Runs daily at 09:00 UTC via pg_cron.
// Finds subscriptions billing in 2 days, sends OneSignal push, logs each notification.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ONESIGNAL_APP_ID = Deno.env.get('ONESIGNAL_APP_ID') ?? '';
const ONESIGNAL_REST_API_KEY = Deno.env.get('ONESIGNAL_REST_API_KEY') ?? '';

Deno.serve(async () => {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  // ── Target date: 2 days from now ────────────────────────────────────────────
  const target = new Date();
  target.setDate(target.getDate() + 2);
  const targetDate = target.toISOString().split('T')[0]; // YYYY-MM-DD

  // ── Fetch subscriptions due on target date ───────────────────────────────────
  const { data: rows, error: fetchError } = await supabase
    .from('subscriptions')
    .select(`
      id,
      name,
      amount,
      currency,
      user_id,
      user_profiles!inner ( onesignal_player_id )
    `)
    .eq('next_billing_date', targetDate)
    .eq('is_active', true)
    .not('user_profiles.onesignal_player_id', 'is', null);

  if (fetchError) {
    console.error('[notify-upcoming] Fetch error:', fetchError.message);
    return new Response(JSON.stringify({ error: fetchError.message }), { status: 500 });
  }

  const results: Array<{ id: string; status: 'sent' | 'failed'; error?: string }> = [];

  for (const row of rows ?? []) {
    const playerId = (row.user_profiles as { onesignal_player_id: string }).onesignal_player_id;
    const amountStr = `${row.currency} ${Number(row.amount).toFixed(2)}`;

    // ── Send push via OneSignal REST API ──────────────────────────────────────
    let notifOk = false;
    try {
      const response = await fetch('https://onesignal.com/api/v1/notifications', {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${ONESIGNAL_REST_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          app_id: ONESIGNAL_APP_ID,
          include_player_ids: [playerId],
          headings: { en: 'Upcoming payment' },
          contents: { en: `${row.name} renews in 2 days — ${amountStr}` },
          url: `subtrack://subscription/${row.id}`,
          data: { subscription_id: row.id },
        }),
      });

      if (response.ok) {
        notifOk = true;
      } else {
        const body = await response.text();
        console.error(`[notify-upcoming] OneSignal error for ${row.id}:`, body);
      }
    } catch (err) {
      console.error(`[notify-upcoming] Network error for ${row.id}:`, err);
    }

    // ── Log the notification attempt ──────────────────────────────────────────
    const { error: logError } = await supabase.from('notification_log').insert({
      subscription_id: row.id,
      notification_type: 'billing_reminder',
    });

    if (logError) {
      console.error(`[notify-upcoming] Log error for ${row.id}:`, logError.message);
    }

    results.push({ id: row.id, status: notifOk ? 'sent' : 'failed' });
  }

  const sent = results.filter((r) => r.status === 'sent').length;
  const failed = results.filter((r) => r.status === 'failed').length;
  console.log(`[notify-upcoming] Done. sent=${sent} failed=${failed} date=${targetDate}`);

  return new Response(
    JSON.stringify({ targetDate, sent, failed, results }),
    { headers: { 'Content-Type': 'application/json' } },
  );
});
