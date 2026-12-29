import { formula } from './formula'
import { openDB } from 'idb'
export type Row = { id: string; title: string; kind: string; [k: string]: any }
export type State = {
  rows: Row[]
  ledger: any[]
  log: any[]
  prefs: any
  rev: number
}
export const uid = () => crypto.randomUUID()
export const now = () => new Date().toISOString()
export const split = (s = '') =>
  s
    .split('|')
    .map((x) => x.trim())
    .filter(Boolean)
export const difficulties = split(
  'Small|Standard|Difficult|Major|Milestone|Boss',
)
export const statuses = split(
  'Available|Backlog|Ready|In progress|Blocked|Completed|Failed|Cancelled',
)
export const stages = split(
  'Undeveloped|Foundation|Developing|Established|Advanced|Completed',
)
export const domain = [
  'Course|Lecture|Exam|Assignment|Study session|Revision|Past paper|Mock exam|Semester',
  'University|Program|Requirement|Scholarship|Professor|Recommendation|Statement|Interview|Visa|Travel',
  'Experiment|Team task|Dataset|Paper|Benchmark|Entity|Deliverable|Bug|Meeting|Risk',
  'Client|Lead|Contact|Project|Service|Product|Proposal|Contract|Invoice|Payment|Expense|Revenue goal|Marketing',
  'Workout|Program|Exercise|Set|Personal record|Measurement|Fitness goal|Progress photo|Recovery day',
  'Series|Episode|Idea|Script|Storyboard|Asset|Voiceover|Recording|Editing|Platform|Analytics|Research|Feedback',
  'Card|Rules|Rulebook|Prototype|Packaging|Supplier|Material|Cost|Playtest|Feedback|Problem|Improvement|Production|Launch|Order|Inventory',
]
export const pipelines = [
  '',
  'Researching|Shortlisted|Preparing|Documents ready|Submitted|Awaiting response|Interview|Accepted|Rejected|Waitlisted|Funding confirmed|Enrolled',
  'Planned|Configured|Running|Completed|Failed|Requires review',
  'Lead|Contacted|Discovery|Proposal sent|Negotiation|Won|In development|Delivered|Paid|Lost',
  '',
  'Idea|Research|Experiment and validation|Script|Storyboard|Recording|Animation|Editing|Review|Scheduled|Published',
  'Concept|Rules development|Card design|Digital prototype|Physical prototype|Playtesting|Revision|Packaging|Manufacturing preparation|Production|Launch',
]
export const types =
  'Quest|Milestone|Boss|Event|Document|Note|Team member|Building|Skill|Achievement|Template'
export const actionable = split(
  'Lecture|Exam|Assignment|Study session|Revision|Mock exam|Requirement|Interview|Experiment|Team task|Deliverable|Bug|Workout|Exercise|Recovery day|Episode|Recording|Editing|Prototype|Playtest|Production|Launch|Quest|Milestone|Boss',
)
export const active = (r: Row) => !r.bin
export const done = (r: Row) => r.status === 'Completed'
export const children = (rows: Row[], id: string) =>
  rows.filter((x) => [x.parent, x.world, x.campaign].includes(id))
export function descendants(rows: Row[], id: string) {
  let ids = new Set([id])
  for (let k = 0; k < ids.size; k++) {
    let size = ids.size
    for (let x of rows)
      if ([x.parent, x.world, x.campaign].some((i) => ids.has(i))) ids.add(x.id)
    if (size === ids.size) break
  }
  return ids
}
export function measure(w: Row, rows: Row[]) {
  let local = rows.filter((r) => active(r) && r.world === w.id),
    items = local.filter((r) =>
      w.method === 'All quests' ? r.quest : r.kind === w.method,
    )
  let summary = local.find(
    (r) => r.kind === 'Aggregate' && r.title === w.method,
  )
  let weight = (r) => (w.method === 'Milestone' ? +r.points || 1 : 1)
  let n =
      items.filter(done).reduce((a, r) => a + weight(r), 0) +
      Number(summary?.value || 0),
    total = Math.max(
      +summary?.total || 0,
      items.reduce((a, r) => a + weight(r), 0) + Number(summary?.value || 0),
    )
  if (w.method === 'Target') {
    n = +w.value
    total = +w.total
  }
  let percent =
    total > 0 && Number.isFinite(n)
      ? Math.min(100, Math.round((n / total) * 1000) / 10)
      : null
  if (w.expression) {
    try {
      percent = formula(w.expression, {
        done: n,
        total,
        value: Number(w.value ?? NaN),
        target: Number(w.total ?? NaN),
      })
      if (percent !== null) percent = Math.round(percent * 10) / 10
    } catch {
      percent = null
    }
  }
  let stage =
    percent === null
      ? -1
      : w.thresholds.split(',').filter((v) => percent >= +v).length - 1
  return {
    n,
    total,
    percent,
    stage,
    label: percent === null ? 'Not tracked yet' : percent + '%',
    name: split(w.stageNames)[stage] || 'Unmeasured',
  }
}
export function balance(s: State, id?: string) {
  return s.ledger
    .filter((x) => !id || x.world === id)
    .reduce((a, x) => a + x.amount, 0)
}
export function level(s: State) {
  let xp = balance(s),
    level = 1,
    cap = +s.prefs.base
  while (xp >= cap && level < 100000) {
    xp -= cap
    level++
    cap += +s.prefs.step
  }
  return { level, xp, cap }
}
export const reward = (s: State, r: Row) =>
  Number(
    r.reward ??
      s.prefs.xp[Math.max(0, difficulties.indexOf(r.difficulty || 'Standard'))],
  )
export function update(s: State, r: Row, reason = 'Saved') {
  let old = s.rows.find((x) => x.id === r.id),
    t = now()
  if (!r.title?.trim()) throw Error('Enter a title')
  let refs = [r.parent, ...(r.deps || [])].filter(Boolean)
  let seen = new Set()
  function check(id) {
    if (id === r.id) throw Error('Circular dependency')
    if (seen.has(id)) return
    seen.add(id)
    let x = s.rows.find((a) => a.id === id)
    if (!x) throw Error('Missing link')
    ;[x.parent, ...(x.deps || [])].filter(Boolean).forEach(check)
  }
  refs.forEach(check)
  if (done(r) && !done(old || ({} as Row))) {
    if (
      r.deps?.some(
        (id) =>
          !s.rows.some((x) => x.id === id && done(x) && x.bin !== 'Trash'),
      )
    )
      throw Error('Finish prerequisites first')
    if (r.phase === 'Failed')
      throw Error('Failed experiments cannot be completed')
    if (['Boss', 'Exam'].includes(r.kind) && !r.outcome)
      throw Error('Record the actual outcome first')
    r.completed = t
    r.historical = false
  }
  if (!done(r)) delete r.completed
  let entries = s.ledger.filter((x) => x.record === r.id),
    amount = entries.reduce((a, x) => a + x.amount, 0)
  let target =
    done(r) && r.quest && !r.historical && r.bin !== 'Trash'
      ? (r.grant ?? reward(s, r))
      : 0
  if (target) r.grant = target
  if (!done(r)) delete r.grant
  if (target !== amount)
    s.ledger.push({
      id: uid(),
      record: r.id,
      world: r.world,
      at: t,
      amount: target - amount,
      reason: (target ? 'Completed • ' : 'Reversed • ') + r.title,
    })
  r.modified = t
  if (old) s.rows[s.rows.indexOf(old)] = r
  else s.rows.push(r)
  s.log.unshift({
    at: t,
    text:
      reason +
      ' • ' +
      r.title +
      (r.phase && old?.phase !== r.phase ? ' → ' + r.phase : ''),
  })
}
const db = openDB('seven-local', 2, {
  upgrade(db, oldVersion) {
    if (oldVersion < 1) db.createObjectStore('game')
    if (oldVersion < 2) db.createObjectStore('recovery')
  },
})
export async function read() {
  let d = await db
  let s = await d.get('game', 'state')
  if (!s) {
    return null
  }
  return s as State
}
export async function initialize(s: State) {
  let d = await db
  await d.add('game', s, 'state')
}
export async function previous() {
  return (await db).get('recovery', 'previous')
}
export async function save(s: State) {
  let tx = (await db).transaction(['game', 'recovery'], 'readwrite')
  let prev = await tx.objectStore('game').get('state')
  if (prev.rev !== s.rev)
    throw Error('Another tab saved changes. Reload before editing.')
  s.rev++
  s.prefs.saved = now()
  await tx.objectStore('recovery').put(prev, 'previous')
  await tx.objectStore('game').put(s, 'state')
  await tx.done
}
