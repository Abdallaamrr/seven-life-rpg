import { readFileSync } from 'node:fs'

import { z } from 'zod'
const [file] = process.argv.slice(2)
if (!file) throw Error('Provide private backup path')
const data = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
let ids = new Set(data.rows.map((r) => z.uuid().parse(r.id)))
if (
  ids.size !== data.rows.length ||
  !ids.has(data.prefs.campaign) ||
  data.prefs.image ||
  data.rows.some(
    (r) =>
      r.image ||
      r.file ||
      [r.campaign, r.world, r.parent, ...(r.deps || [])].some(
        (k) => k && !ids.has(k),
      ),
  )
)
  throw Error('Resolve linked records or file attachments before importing')
const xp = data.ledger.reduce((s, e) => s + z.number().int().parse(e.amount), 0)
console.log({
  records: ids.size,
  events: data.ledger.length,
  xp,
  lectures: data.rows.filter((a) => a.kind === 'Lecture').length,
  completed: data.rows.filter(
    (a) => a.kind === 'Lecture' && a.status === 'Completed',
  ).length,
})
console.log('Preview only. One-time import disabled.')
