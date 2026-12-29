import pg from 'pg'
export const config = {
  uri: process.env.DATABASE_URL,
  auth: process.env.NEON_AUTH_URL,
  jwks: process.env.NEON_JWKS_URL,
}
if (!config.uri || !config.auth || !config.jwks)
  throw Error(
    'Set DATABASE_URL, NEON_AUTH_URL and NEON_JWKS_URL in the server environment',
  )
const url = new URL(config.uri)
if (
  url.username !== 'seven_app' ||
  !url.hostname.endsWith('.neon.tech') ||
  url.pathname !== '/neondb'
)
  throw Error('Unexpected database identity')
export const pool = new pg.Pool({
  host: url.hostname.replace(/^(ep-[^.]+?)(?:-pooler)?\./, '$1-pooler.'),
  user: url.username,
  database: 'neondb',
  password: decodeURIComponent(url.password),
  ssl: { rejectUnauthorized: true },
  max: 4,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 10000,
})
pool.on('error', () => console.error('Idle database connection ended'))
export async function transaction(id, fn) {
  let c = await pool.connect()
  try {
    await c.query('BEGIN')
    await c.query("SELECT set_config('seven.user_id',$1,true)", [id])
    let result = await fn(c)
    await c.query('COMMIT')
    return result
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {})
    throw e
  } finally {
    c.release()
  }
}
