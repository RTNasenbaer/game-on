// Supabase Edge Function: führt den Wikipedia-Sync aus. Ein pg_cron-Job ruft sie alle
// 5 Minuten auf (siehe supabase/cron.sql). Geschützt über einen geheimen Header.
import { main } from '../../../sync/sync.mjs'

Deno.serve(async (req) => {
  const secret = Deno.env.get('SYNC_SECRET')
  if (!secret || req.headers.get('x-sync-secret') !== secret) return new Response('forbidden', { status: 403 })
  const started = Date.now()
  try {
    await main()
    return new Response(`ok in ${Date.now() - started} ms`)
  } catch (e) {
    console.error(e)
    return new Response(String(e), { status: 500 })
  }
})
