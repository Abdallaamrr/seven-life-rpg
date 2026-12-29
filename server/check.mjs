import { pool, config } from './config.mjs'
try {
  console.log(
    (
      await pool.query(
        "select current_database(),current_user,1 as connected, (select extversion from pg_extension where extname='vector') vector, (select count(*) from seven.records) visible_without_context",
      )
    ).rows,
  )
  for (let route of ['/.well-known/jwks.json', '/get-session']) {
    let r = await fetch(config.auth + route)
    console.log(route, r.status)
    if (r.ok) {
      let data = await r.json()
      console.log(data?.keys?.map((k) => k.alg) || 'reachable')
    }
  }
} catch (e) {
  console.log(e.code || 'connection failed')
  process.exitCode = 1
} finally {
  await pool.end()
}
