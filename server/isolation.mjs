import { pool } from './config.mjs'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
const c = await pool.connect()
try {
  let a = randomUUID(),
    b = randomUUID(),
    key = randomUUID(),
    ctx = (id) => c.query("select set_config('seven.user_id',$1,true)", [id])
  await c.query('begin')
  await ctx(a)
  assert.equal(
    (await c.query('select seven.verified_player() ok')).rows[0].ok,
    false,
  )
  await c.query(
    "insert into seven.players(owner_id,preferences) values($1,'{}')",
    [a],
  )
  await c.query(
    "insert into seven.records(owner_id,id,kind,title,data,position,created_at,updated_at) values($1,$2,'Quest','RLS probe','{}',0,now(),now())",
    [a, key],
  )
  await c.query(
    "insert into seven.documents(owner_id,record_id,hash,model,embedding) values($1,$2,'probe','test',$3)",
    [a, key, JSON.stringify(Array(384).fill(0.01))],
  )
  await c.query(
    "insert into seven.xp(owner_id,id,record_id,amount,reason,created_at) values($1,$2,$3,1,'probe',now())",
    [a, randomUUID(), key],
  )
  await ctx(b)
  for (let table of ['players', 'records', 'xp', 'documents'])
    assert.equal(
      (
        await c.query('select 1 from seven.' + table + ' where owner_id=$1', [
          a,
        ])
      ).rowCount,
      0,
    )
  assert.equal(
    (
      await c.query("update seven.records set title='invalid' where id=$1", [
        key,
      ])
    ).rowCount,
    0,
  )
  assert.equal(
    (await c.query('delete from seven.records where id=$1', [key])).rowCount,
    0,
  )
  await c.query('savepoint isolation')
  await assert.rejects(
    c.query(
      "insert into seven.xp(owner_id,id,amount,reason,created_at) values($1,$2,1,'invalid',now())",
      [a, randomUUID()],
    ),
    { code: '42501' },
  )
  await c.query('rollback to savepoint isolation')
  await ctx(a)
  assert.equal(
    (await c.query('select 1 from seven.records where id=$1', [key])).rowCount,
    1,
  )
  console.log(
    'Two transaction contexts isolated. Reads, write, delete, XP and vector access tested.',
  )
} finally {
  await c.query('rollback')
  c.release()
  await pool.end()
}
