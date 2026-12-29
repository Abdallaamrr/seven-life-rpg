import { z } from 'zod'
import { createHash, randomUUID } from 'node:crypto'
import { transaction } from './config.mjs'
const id = z.uuid()
const record = z
  .object({
    id,
    title: z.string().trim().min(1).max(500),
    kind: z.string().min(1).max(100),
    created: z.iso.datetime(),
    modified: z.iso.datetime().optional(),
    parent: id.or(z.literal('')).optional(),
    world: id.optional(),
    campaign: id.optional(),
    deps: z.array(id).optional(),
    date: z.iso.date().or(z.literal('')).optional(),
    reward: z.number().int().min(0).max(1000000).nullable().optional(),
    position: z.number().int().nonnegative(),
  })
  .passthrough()
const prefs = z
  .object({
    name: z.string().trim().min(1),
    campaign: id,
    xp: z.array(z.number().int().min(0).max(1000000)).length(6),
    base: z.number().positive(),
    step: z.number().nonnegative(),
    zone: z.string().refine((v) => {
      try {
        new Intl.DateTimeFormat('en', { timeZone: v })
        return true
      } catch {
        return false
      }
    }),
  })
  .passthrough()
export const change = z
  .object({
    op: id,
    rev: z.number().int().nonnegative(),
    prefs,
    put: z.array(record),
    remove: z.array(id),
    adjust: z
      .object({
        reason: z.string().min(1),
        amount: z.number().int().min(-1000000).max(1000000),
      })
      .optional(),
    action: z.string().max(1200).optional(),
  })
  .strict()
export const fail = (message, status = 400) => {
  throw Object.assign(Error(message), { safe: true, status })
}
const model = () => process.env.EMBED_MODEL
const vectorSource = (a) =>
  [a.title, a.notes, a.script]
    .filter((x) => typeof x === 'string')
    .join(' ')
    .normalize('NFKC')
    .trim()
    .slice(0, 5000)
export async function load(owner, run = transaction) {
  return run(owner, async (c) => {
    let player = (
      await c.query(
        'SELECT preferences,revision FROM seven.players WHERE owner_id=$1 FOR SHARE',
        [owner],
      )
    ).rows[0]
    if (!player) return null
    let rows = (
      await c.query(
        `SELECT data||jsonb_strip_nulls(jsonb_build_object('id',id,'title',title,'kind',kind,'campaign',campaign_id,'world',world_id,'parent',parent_id,'date',due,'bin',bin,'status',status,'created',created_at,'modified',updated_at)) AS item FROM seven.records WHERE owner_id=$1 ORDER BY position`,
        [owner],
      )
    ).rows.map(({ item }) => ({
      ...item,
      created: new Date(item.created).toISOString(),
      modified: new Date(item.modified).toISOString(),
    }))
    let ledger = (
      await c.query(
        'SELECT id,world_id AS world,record_id AS record,amount,reason,created_at AS at FROM seven.xp WHERE owner_id=$1 ORDER BY created_at',
        [owner],
      )
    ).rows
    let log = (
      await c.query(
        'SELECT created_at AS at,description AS text FROM seven.history WHERE owner_id=$1 ORDER BY created_at DESC LIMIT 500',
        [owner],
      )
    ).rows
    return {
      rows,
      prefs: player.preferences,
      rev: +player.revision,
      ledger,
      log,
    }
  })
}
export async function apply(owner, payload, run = transaction) {
  let { op, rev, prefs: p, put, remove, adjust, action } = change.parse(payload)
  if (p.image || put.some((x) => x.file || x.image))
    fail('Cloud attachments are disabled until object storage is configured.')
  return run(owner, async (c) => {
    if (rev === 0)
      await c.query(
        'insert into seven.players(owner_id,preferences) values($1,$2) on conflict do nothing',
        [owner, p],
      )
    let prev = (
      await c.query(
        'select revision,preferences from seven.players where owner_id=$1 for update',
        [owner],
      )
    ).rows[0]
    if (!prev) fail('No player', 404)
    if (
      (
        await c.query(
          'select 1 from seven.operations where owner_id=$1 and id=$2',
          [owner, op],
        )
      ).rowCount
    )
      return { reload: true }
    if (+prev.revision !== rev)
      fail(
        'Conflict. Another device saved changes. Export any local edits before reloading.',
        409,
      )
    if (!rev && put.some((x) => !['World', 'Campaign'].includes(x.kind)))
      fail('Start with empty templates')
    if (
      put.length !== new Set(put.map((x) => x.id)).size ||
      put.some((x) => remove.includes(x.id))
    )
      fail('Duplicate operation')
    let existing = new Map(
      (
        await c.query(
          'select id,kind,status,world_id,data,bin from seven.records where owner_id=$1 and id=any($2::uuid[])',
          [owner, [...remove, ...put.map((a) => a.id)]],
        )
      ).rows.map((a) => [a.id, a]),
    )
    let transactions = []
    async function award(record, world, amount, reason) {
      if (!amount) return
      let entry = {
        id: randomUUID(),
        record,
        world,
        amount,
        reason,
        at: new Date().toISOString(),
      }
      await c.query(
        'insert into seven.xp(owner_id,id,record_id,world_id,amount,reason,created_at) values($1,$2,$3,$4,$5,$6,$7)',
        [owner, entry.id, record, world, amount, reason, entry.at],
      )
      transactions.push(entry)
    }
    for (let key of remove) {
      if (existing.get(key)?.bin !== 'Trash')
        fail('Move to trash before erasing')
    }
    if (remove.length)
      await c.query(
        'delete from seven.records where owner_id=$1 and id=any($2::uuid[])',
        [owner, remove],
      )
    if (!p.semantic)
      await c.query('delete from seven.documents where owner_id=$1', [owner])
    for (let a of put) {
      let {
          id,
          kind,
          title,
          world,
          campaign,
          parent,
          date,
          status,
          bin,
          position,
          created,
          modified,
          grant,
          historical,
          ...data
        } = a,
        old = existing.get(id)
      if (old && old.kind !== kind) fail('Record type cannot change')
      if (
        (kind === 'World' && !campaign) ||
        (kind === 'Campaign' && (world || campaign)) ||
        (kind !== 'Campaign' && !campaign && !world)
      )
        fail('Invalid parent')
      if (kind === 'World' && (!data.thresholds || !data.stageNames))
        fail('Invalid world')
      if (old?.data.historical && historical && status === 'Completed')
        data.historical = true
      let finished =
        !data.historical &&
        status === 'Completed' &&
        data.quest === true &&
        bin !== 'Trash'
      if (
        finished &&
        ((['Exam', 'Boss'].includes(kind) && !data.outcome) ||
          data.phase === 'Failed' ||
          data.checks?.some((x) => !x.checked))
      )
        fail('Missing completion criteria')
      let before = old?.data.grant ?? 0,
        after = finished
          ? (old?.data.grant ??
            data.reward ??
            p.xp[
              Math.max(
                0,
                [
                  'Small',
                  'Standard',
                  'Difficult',
                  'Major',
                  'Milestone',
                  'Boss',
                ].indexOf(data.difficulty || 'Standard'),
              )
            ])
          : 0
      if (before && old.world_id !== world)
        fail('Reverse completion before changing worlds')
      if (finished) data.grant = after
      await award(
        id,
        world,
        after - before,
        (after ? 'Completed • ' : 'Reversed • ') + title,
      )
      await c.query(
        `insert into seven.records(owner_id,id,kind,title,campaign_id,world_id,parent_id,due,status,bin,data,position,created_at,updated_at) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
on conflict(owner_id,id) do update set title=excluded.title,campaign_id=excluded.campaign_id,world_id=excluded.world_id,parent_id=excluded.parent_id,due=excluded.due,status=excluded.status,bin=excluded.bin,data=excluded.data,position=excluded.position,updated_at=excluded.updated_at`,
        [
          owner,
          id,
          kind,
          title,
          campaign || null,
          world || null,
          parent || null,
          date || null,
          status || null,
          bin || null,
          data,
          position,
          created,
          modified || created,
        ],
      )
      if (
        p.semantic &&
        model() &&
        !bin &&
        ['Quest', 'Course', 'Paper', 'Experiment', 'Episode', 'Note'].includes(
          kind,
        )
      ) {
        let hash = createHash('sha256').update(vectorSource(a)).digest('hex')
        await c.query(
          `insert into seven.documents(owner_id,record_id,hash,model) values($1,$2,$3,$4) on conflict(owner_id,record_id) do update set hash=excluded.hash,model=excluded.model,embedding=null,attempts=0,retry_at=now(),indexed_at=null where documents.hash<>excluded.hash or documents.model<>excluded.model`,
          [owner, id, hash, model()],
        )
      } else if (p.semantic)
        await c.query(
          'delete from seven.documents where owner_id=$1 and record_id=$2',
          [owner, id],
        )
    }
    let graph = new Map(
      (
        await c.query(
          "select id,kind,world_id,campaign_id,parent_id,status,bin,data->'deps' as deps from seven.records where owner_id=$1",
          [owner],
        )
      ).rows.map((x) => [x.id, x]),
    )
    if (
      graph.get(p.campaign)?.kind !== 'Campaign' ||
      graph.get(p.campaign)?.bin
    )
      fail('Invalid campaign')
    let seen = new Set(),
      stack = new Set()
    function visit(id) {
      if (stack.has(id)) fail('Circular reference')
      if (seen.has(id)) return
      let a = graph.get(id)
      if (!a) fail('Missing reference')
      stack.add(id)
      if (
        (a.world_id && graph.get(a.world_id)?.kind !== 'World') ||
        (a.campaign_id && graph.get(a.campaign_id)?.kind !== 'Campaign')
      )
        fail('Invalid relationship')
      for (let key of [
        a.world_id,
        a.campaign_id,
        a.parent_id,
        ...(a.deps || []),
      ].filter(Boolean))
        visit(key)
      stack.delete(id)
      seen.add(id)
    }
    for (let a of graph.values()) visit(a.id)
    for (let a of put)
      if (
        a.status === 'Completed' &&
        existing.get(a.id)?.status !== 'Completed' &&
        a.deps?.some(
          (id) => graph.get(id)?.status !== 'Completed' || graph.get(id)?.bin,
        )
      )
        fail('Prerequisites incomplete')
    if (adjust) await award(null, null, adjust.amount, adjust.reason)
    await c.query(
      'update seven.players set preferences=$2,revision=revision+1,updated_at=now() where owner_id=$1',
      [owner, p],
    )
    await c.query(
      'insert into seven.operations(owner_id,id,revision) values($1,$2,$3)',
      [owner, op, rev + 1],
    )
    if (action)
      await c.query(
        'insert into seven.history(owner_id,created_at,description) values($1,now(),$2)',
        [owner, action],
      )
    return { rev: rev + 1, transactions }
  })
}
export async function embed(text) {
  if (!process.env.EMBED_URL || !model())
    fail('Embedding service not configured', 503)
  let res = await fetch(process.env.EMBED_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(process.env.EMBED_KEY
        ? { Authorization: 'Bearer ' + process.env.EMBED_KEY }
        : {}),
    },
    body: JSON.stringify({ input: text, model: model() }),
    signal: AbortSignal.timeout(12000),
  })
  if (!res.ok) fail('Embedding provider unavailable', 503)
  let v = z
    .array(z.number())
    .length(384)
    .parse((await res.json()).data[0].embedding)
  return JSON.stringify(v)
}
export async function indexOne(owner) {
  let item = await transaction(
    owner,
    async (c) =>
      (
        await c.query(
          `select d.record_id,d.hash,r.title,r.data from seven.documents d join seven.records r on (r.owner_id,r.id)=(d.owner_id,d.record_id) where d.owner_id=$1 and d.embedding is null and d.model=$2 and d.retry_at<=now() and d.attempts<5 and r.bin is null limit 1`,
          [owner, model()],
        )
      ).rows[0],
  )
  if (!item) return false
  try {
    let vector = await embed(vectorSource({ ...item.data, title: item.title }))
    await transaction(owner, (c) =>
      c.query(
        'update seven.documents set embedding=$1,indexed_at=now() where owner_id=$2 and record_id=$3 and hash=$4 and model=$5',
        [vector, owner, item.record_id, item.hash, model()],
      ),
    )
  } catch {
    await transaction(owner, (c) =>
      c.query(
        "update seven.documents set attempts=attempts+1,retry_at=now()+interval '1 minute' where owner_id=$1 and record_id=$2 and hash=$3",
        [owner, item.record_id, item.hash],
      ),
    )
  }
  return true
}
