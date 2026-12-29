import { pool } from './config.mjs'
import { apply, load } from './store.mjs'
import assert from 'node:assert/strict'
import { randomUUID as uuid } from 'node:crypto'
let c = await pool.connect(),
  a = uuid(),
  b = uuid(),
  campaign = uuid(),
  world = uuid(),
  quest = uuid(),
  created = new Date().toISOString()
try {
  await c.query('begin')
  async function run(id, fn) {
    await c.query("select set_config('seven.user_id',$1,true)", [id])
    return fn(c)
  }
  let prefs = {
    name: 'Synthetic',
    campaign,
    zone: 'UTC',
    base: 100,
    step: 50,
    xp: [10, 25, 50, 100, 250, 500],
  }
  let put = [
    { id: campaign, title: 'Course', kind: 'Campaign', created, position: 0 },
    {
      id: world,
      title: 'Study',
      kind: 'World',
      created,
      campaign,
      thresholds: '0,100',
      stageNames: 'New|Done',
      position: 1,
    },
  ]
  const change = (rev, put) => ({ op: uuid(), rev, put, prefs, remove: [] })
  await apply(a, change(0, put), run)
  let q = {
    id: quest,
    title: 'Example',
    kind: 'Quest',
    created,
    position: 2,
    world,
    quest: true,
    status: 'Completed',
  }
  let op = change(1, [q])
  await apply(a, op, run)
  assert.equal((await apply(a, op, run)).reload, true)
  await assert.rejects(apply(a, change(1, [q]), run), { status: 409 })
  assert.equal((await load(a, run)).ledger.length, 1)
  assert.equal((await load(a, run)).ledger[0].amount, 25)
  assert.equal(await load(b, run), null)
  await apply(a, change(2, [{ ...q, status: 'Available' }]), run)
  assert.equal(
    (await load(a, run)).ledger.reduce((n, x) => n + x.amount, 0),
    0,
  )
  await c.query('set constraints all immediate')
  console.log(
    'Neon store passed create, read, update, isolation, idempotency, stale revision, XP reversal and foreign keys',
  )
} finally {
  await c.query('rollback')
  c.release()
  await pool.end()
}
