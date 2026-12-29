import express from 'express'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { z } from 'zod'
import path from 'node:path'
import { config, pool, transaction } from './config.mjs'
import { apply, load, embed, indexOne, fail } from './store.mjs'
const app = express(),
  origin = process.env.ORIGIN || 'http://localhost:4174'
const keys = createRemoteJWKSet(new URL(config.jwks))
app.disable('x-powered-by')
app.use(
  helmet({
    strictTransportSecurity: origin.startsWith('https:'),
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    contentSecurityPolicy: {
      directives: {
        connectSrc: ["'self'", new URL(config.auth).origin],
        imgSrc: ["'self'", 'data:', 'blob:'],
        upgradeInsecureRequests: origin.startsWith('https:') ? [] : null,
      },
    },
  }),
)
app.use(
  '/api',
  rateLimit({ limit: 120, windowMs: 60000 }),
  (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (req.method !== 'GET' && req.headers.origin !== origin)
      return res.sendStatus(403)
    next()
  },
)
app.get('/api/health', async (req, res) => {
  await pool.query('SELECT 1')
  res.json({ ok: true })
})
app.get('/api/config', (req, res) =>
  res.json({
    auth:
      origin.startsWith('http://localhost:') ||
      process.env.PRODUCTION_GOOGLE_READY === 'true'
        ? config.auth
        : null,
    semantic: !!(process.env.EMBED_MODEL && process.env.EMBED_URL),
  }),
)
app.use('/api', async (req, res, next) => {
  let token = req.get('authorization')?.match(/^Bearer (\S+)$/)?.[1]
  if (!token) return res.sendStatus(401)
  try {
    let { payload } = await jwtVerify(token, keys, {
      algorithms: ['EdDSA'],
      requiredClaims: ['sub', 'exp', 'iat'],
      maxTokenAge: '1h',
    })
    req.owner = z.uuid().parse(payload.sub)
    if (
      !(await transaction(
        req.owner,
        async (c) =>
          (await c.query('select seven.verified_player() as ok')).rows[0].ok,
      ))
    )
      return res.sendStatus(403)
    next()
  } catch {
    return res.sendStatus(401)
  }
})
app.use('/api', express.json({ limit: '2mb' }))
app.get('/api/game', async (req, res) => res.json(await load(req.owner, transaction)))
app.post('/api/game', async (req, res) => {
  let result = await apply(req.owner, req.body, transaction)
  res.json(result)
  if (req.body.prefs.semantic) drain(req.owner)
})
let running = new Set()
async function drain(owner) {
  if (running.has(owner)) return
  running.add(owner)
  try {
    for (let i = 0; i < 20 && (await indexOne(owner, transaction)); i++) {}
  } catch {
    console.warn('Indexing unavailable')
  } finally {
    running.delete(owner)
  }
}
app.post(
  '/api/search',
  rateLimit({ limit: 20, windowMs: 60000 }),
  async (req, res) => {
    let owner = req.owner,
      q = z.string().trim().min(1).max(500).parse(req.body.query)
    let enabled = await transaction(
      owner,
      async (c) =>
        (
          await c.query(
            "select preferences->'semantic' as enabled from seven.players where owner_id=$1",
            [owner],
          )
        ).rows[0]?.enabled,
    )
    if (enabled !== true) fail('Enable semantic search first', 403)
    let v = await embed(q)
    res.json(
      await transaction(
        owner,
        async (c) =>
          (
            await c.query(
              `select r.id from seven.documents d join seven.records r on (r.owner_id,r.id)=(d.owner_id,d.record_id) where d.owner_id=$1 and r.bin is null and d.model=$2 and d.embedding is not null order by d.embedding <=> $3::vector limit 15`,
              [owner, process.env.EMBED_MODEL, v],
            )
          ).rows,
      ),
    )
    drain(owner)
  },
)
app.delete('/api/game', async (req, res) => {
  if (req.body.confirm !== 'DELETE GAME') fail('Explicit confirmation required')
  await transaction(req.owner, (c) =>
    c.query('delete from seven.players where owner_id=$1', [req.owner]),
  )
  res.sendStatus(204)
})
app.use('/api', (req, res) => res.sendStatus(404))
app.use(express.static('seven-dist', { index: false }))
app.get(
  ['/', '/app', '/local', '/login', '/onboarding', '/privacy', '/templates'],
  (req, res) => res.sendFile(path.resolve('seven-dist/index.html')),
)
app.use((err, req, res, next) => {
  let status = err.safe
    ? err.status
    : err instanceof z.ZodError || err.type === 'entity.parse.failed'
      ? 400
      : 500
  res.status(status).json({
    error: err.safe
      ? err.message
      : status === 400
        ? 'Invalid input'
        : 'Unable to process operation',
  })
})
app.listen(
  Number(process.env.PORT || 4174),
  process.env.BIND || 'localhost',
  () => console.log('SEVEN server ready'),
)
