// Setzt das Passwort eines Nutzers zurück (es gibt keinen E-Mail-Versand).
// Aufruf:  node --env-file=.env.local admin/reset-password.mjs freund@example.com
// Gibt ein neues Zufallspasswort aus, das du der Person schickst. Sie kann es danach
// unter Konto → Sicherheit selbst ändern.
import { randomBytes } from 'node:crypto'

const email = process.argv[2]?.toLowerCase()
const { SUPABASE_URL: url, SUPABASE_SERVICE_KEY: key } = process.env
if (!email) { console.error('Aufruf: node --env-file=.env.local admin/reset-password.mjs <email>'); process.exit(1) }
if (!url || !key) { console.error('SUPABASE_URL und SUPABASE_SERVICE_KEY fehlen (.env.local)'); process.exit(1) }

const api = (path, init = {}) => fetch(`${url}/auth/v1/admin/${path}`, {
  ...init, headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
}).then(async (r) => { if (!r.ok) throw new Error(`${r.status} ${await r.text()}`); return r.json() })

let user
for (let page = 1; !user; page++) {
  const { users } = await api(`users?page=${page}&per_page=200`)
  if (!users.length) break
  user = users.find((u) => u.email?.toLowerCase() === email)
}
if (!user) { console.error(`Kein Konto mit ${email} gefunden.`); process.exit(1) }

const password = randomBytes(9).toString('base64url')
await api(`users/${user.id}`, { method: 'PUT', body: JSON.stringify({ password }) })
console.log(`Neues Passwort für ${email}: ${password}`)
