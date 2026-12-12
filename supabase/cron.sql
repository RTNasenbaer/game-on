-- Zeitgeber für den Sync: ruft alle 5 Minuten die Edge Function "sync" auf.
-- GitHub Actions startet geplante Workflows nur unzuverlässig (teils stundenlang nicht),
-- deshalb läuft der Takt in der Datenbank. Der GitHub-Workflow bleibt als Reserve.
--
-- Voraussetzung: Function deployt und Secret gesetzt
--   npx supabase functions deploy sync --project-ref <ref> --no-verify-jwt --use-api
--   npx supabase secrets set SYNC_SECRET=<geheim> --project-ref <ref>
-- und dasselbe Geheimnis im Vault:
--   select vault.create_secret('<geheim>', 'sync_secret');

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('game-on-sync') where exists (select 1 from cron.job where jobname = 'game-on-sync');
select cron.schedule('game-on-sync', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://pbfywfvzhkqgjfqrgzkx.supabase.co/functions/v1/sync',
    headers := jsonb_build_object('x-sync-secret',
      (select decrypted_secret from vault.decrypted_secrets where name = 'sync_secret')),
    timeout_milliseconds := 120000
  )
$$);
