-- Enable pg_cron and pg_net extensions (required for scheduled HTTP calls)
-- Run this migration AFTER deploying the notify-upcoming edge function.
-- Replace <project-ref> with your Supabase project reference ID.

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Schedule the notify-upcoming edge function to run daily at 09:00 UTC.
-- Adjust the URL to match your Supabase project ref.
SELECT cron.schedule(
  'notify-upcoming-daily',              -- job name (unique)
  '0 9 * * *',                          -- cron expression: 09:00 UTC every day
  $$
    SELECT net.http_post(
      url     := 'https://<project-ref>.supabase.co/functions/v1/notify-upcoming',
      headers := jsonb_build_object(
        'Content-Type',  'application/json',
        'Authorization', 'Bearer ' || current_setting('app.supabase_anon_key', true)
      ),
      body    := '{}'::jsonb
    );
  $$
);
