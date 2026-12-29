import React, { useState as use, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  House,
  Map as MapIcon,
  ScrollText,
  CalendarDays,
  UserRound,
  Trophy,
  BookOpen,
  ChartNoAxesCombined,
  Settings,
  Plus,
  Search,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Box,
  LayoutDashboard,
  Compass,
  Ellipsis,
  Trash2,
  Pencil,
  Archive,
  Copy,
  Clock3,
  Star,
  Swords,
  Diamond,
  Volume2,
  VolumeX,
  HelpCircle,
  PanelRight,
  ArrowRight,
  RotateCcw,
  Download,
  LockKeyhole,
  Menu,
  Sparkles,
  GripVertical,
} from 'lucide-react'
import Papa from 'papaparse'
import { formula } from './formula'
import {
  read,
  previous,
  save,
  Row,
  State,
  active,
  done,
  descendants,
  measure,
  level,
  balance,
  reward,
  update,
  uid,
  now,
  types,
  actionable,
  split,
  statuses,
  difficulties,
  stages,
} from './engine'
import SkillTree, { skillReady } from './SkillTree'
import Insights from './Insights'
import Welcome from './Welcome'
import {
  login,
  logout,
  connect,
  cloud,
  sync,
  openCloud,
  options,
  request,
} from './cloud'
import { conflicts, interval, nextDate } from './schedule.mjs'
const MapScene = React.lazy(() => import('./Map'))
const Explore = React.lazy(() => import('./Explore'))
function art(w) {
  return w.image || '/' + [0, 1, 2, 3, 5, 6, 7, 4][w.model ?? 7] + '.webp'
}
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/cinzel/600.css'
import './style.css'
const nav = [
  'Nexus',
  'World Map',
  'Quests',
  'Calendar',
  'Character',
  'Achievements',
  'Chronicle',
  'Analytics',
  'Settings',
]
const symbols = [
  House,
  MapIcon,
  ScrollText,
  CalendarDays,
  UserRound,
  Trophy,
  BookOpen,
  ChartNoAxesCombined,
  Settings,
]
const themes = ['Plum', 'Midnight', 'Obsidian', 'Emerald', 'Arctic', 'Light']
const names = [
  'Academy',
  'Gateway',
  'Laboratory',
  'City',
  'Forge',
  'Studio',
  'Workshop',
  'Nexus',
]
const dateKey = (d: Date) => d.toISOString().slice(0, 10)
const parse = (d: string) => new Date(d + 'T12:00:00Z')
const shift = (d, n) => {
  let x = parse(d)
  x.setUTCDate(x.getUTCDate() + n)
  return dateKey(x)
}
const pretty = (d, options: any = { month: 'short', day: 'numeric' }) =>
  d ? parse(d).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' }) : ''
function download(data, file) {
  let a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data]))
  a.download = file
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
const opts = (a: any[]) =>
  a.map((v, i) => (
    <option key={i} value={v.id ?? v}>
      {v.title ?? v}
    </option>
  ))
function Field({
  r,
  set,
  k,
  label = k,
  type = 'text',
  list,
  required = false,
  min,
  wide = false,
}: any) {
  let props = {
    'aria-label': label,
    value: r[k] ?? '',
    required,
    onChange: (e) =>
      set({
        ...r,
        [k]:
          type === 'number' && e.target.value !== ''
            ? +e.target.value
            : e.target.value,
      }),
  }
  return (
    <label className={wide ? 'wide' : ''}>
      {label}
      {list ? (
        <select {...props}>{opts(list)}</select>
      ) : type === 'area' ? (
        <textarea dir="auto" {...props} />
      ) : type === 'checkbox' ? (
        <input
          type="checkbox"
          checked={!!r[k]}
          onChange={(e) => set({ ...r, [k]: e.target.checked })}
        />
      ) : (
        <input
          dir="auto"
          type={type}
          min={min}
          step={type === 'number' ? 'any' : undefined}
          {...props}
        />
      )}
    </label>
  )
}
function fileInput(r, set, key = 'image') {
  return (
    <label className="wide">
      {key === 'image' ? 'Custom photo' : 'Attachment • PDF, image or text'}
      <input
        type="file"
        accept={
          key === 'image'
            ? 'image/png,image/jpeg,image/webp'
            : 'image/png,image/jpeg,image/webp,text/plain,application/pdf'
        }
        onChange={async (e) => {
          let f = e.target.files?.[0]
          if (!f) return
          if (
            f.size > 5000000 ||
            ![
              'image/png',
              'image/jpeg',
              'image/webp',
              ...(key === 'file' ? ['application/pdf', 'text/plain'] : []),
            ].includes(f.type)
          )
            return alert('Choose a supported file under 5 MB')
          let reader = new FileReader()
          reader.onload = () =>
            set({ ...r, [key]: reader.result, [key + 'Name']: f.name })
          reader.readAsDataURL(f)
        }}
      />
      {r[key] && (
        <span>
          <a href={r[key]} download={r[key + 'Name']}>
            Download
          </a>{' '}
          <button type="button" onClick={() => set({ ...r, [key]: '' })}>
            Remove
          </button>
        </span>
      )}
    </label>
  )
}
function Timer({ minutes }) {
  let [left, L] = use(minutes * 60),
    [run, R] = use(false)
  useEffect(() => {
    if (!run) return
    let end = Date.now() + left * 1000,
      t = setInterval(() => {
        let n = Math.max(0, Math.ceil((end - Date.now()) / 1000))
        L(n)
        if (!n) R(false)
      }, 250)
    return () => clearInterval(t)
  }, [run])
  return (
    <div className="line">
      <Clock3 />
      <b>
        Focus • {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
      </b>
      <button onClick={() => R(!run)}>{run ? 'Pause' : 'Start'}</button>
      <button
        onClick={() => {
          R(false)
          L(minutes * 60)
        }}
      >
        Reset
      </button>
    </div>
  )
}
function Modal({ close, children }) {
  let ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <section>
        <button className="close" aria-label="Close" onClick={close}>
          <X />
        </button>
        {children}
      </section>
    </dialog>
  )
}
function App({ initial }: { initial: State }) {
  const [s, S] = use(initial),
    [page, Page] = use('World Map'),
    [modal, M] = use(''),
    [r, R] = use<any>({}),
    [query, Q] = use(''),
    [filter, F] = use(''),
    [world, W] = use(''),
    [status, H] = use(''),
    [mode, V] = use('List'),
    [editing, E] = use(false),
    [toast, T] = use(''),
    [selected, B] = use<string[]>([]),
    [date, D] = use(''),
    [online, O] = use(navigator.onLine),
    [panel, P] = use(false),
    [csv, C] = use<any[]>([]),
    [sort, Sort] = use('Default'),
    [undo, U] = use<State | null>(null),
    [tick, Tick] = use(0)
  let busy = useRef(false),
    timer = useRef<any>(0)
  const p = s.prefs,
    all = s.rows,
    find = (id) => all.find((a) => a.id === id),
    campaign = find(p.campaign)!,
    worlds = all.filter(
      (a) => active(a) && a.campaign === p.campaign && a.kind === 'World',
    ),
    w = worlds.find((a) => a.id === page)
  const rows = React.useMemo(
      () =>
        all.filter(
          (a) =>
            active(a) &&
            (a.campaign === p.campaign || worlds.some((b) => a.world === b.id)),
        ),
      [all, p.campaign],
    ),
    quests = rows.filter((a) => a.quest),
    open = quests.filter(
      (a) => !done(a) && !['Cancelled', 'Failed'].includes(a.status),
    ),
    ordered = (a, b) =>
      (a.date || '9999').localeCompare(b.date || '9999') ||
      +(b.priority === 'High') - +(a.priority === 'High') ||
      (a.time || '').localeCompare(b.time || '')
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: p.zone }).format(
      new Date(),
    ),
    day = date || today,
    agenda = rows
      .filter(
        (a) =>
          a.date &&
          !done(a) &&
          a.kind !== 'Measurement' &&
          a.status !== 'Cancelled',
      )
      .sort(ordered)
  const { level: l, xp, cap } = level(s),
    avatar = p.image || '/8.webp',
    map = page === 'World Map' && p.view !== 'Dashboard'
  const blocked = (a) =>
    a.deps
      ?.filter(
        (id) => !done(find(id) || ({} as Row)) || find(id)?.bin === 'Trash',
      )
      .map((id) => find(id)?.title || 'Missing prerequisite') || []
  const suggest = open
    .filter(
      (a) =>
        !blocked(a).length &&
        a.status !== 'Blocked' &&
        (!p.available || !a.duration || a.duration <= p.available),
    )
    .sort(ordered)[0]
  const title = (a) =>
    a.title + (a.verification === 'Proposed' ? ' · Proposed' : '')
  const label = (a) =>
    (find(a.parent)?.title ? find(a.parent).title + ' / ' : '') + title(a)
  const group = (a) => find(a.world)?.title || a.kind
  const categories = (a?: Row) =>
    Array.from(
      new Set(
        split(
          (a?.categories || worlds.map((b) => b.categories).join('|')) +
            '|' +
            types,
        ),
      ),
    )
  function notify(msg) {
    T(msg)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => T(''), 4200)
  }
  function go(n) {
    Page(n)
    M('')
    P(false)
    Q('')
    H('')
    F('')
    W('')
    B([])
    V(n === 'Calendar' ? 'Month' : 'List')
    Sort('Default')
    D('')
    document.querySelector('main')?.scrollTo(0, 0)
  }
  const [matches, Matches] = use<string[]>([])
  function search() {
    Matches([])
    Q('')
    M('Search')
  }
  useEffect(() => {
    let key = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        search()
      }
    }
    let on = () => O(navigator.onLine),
      t = setInterval(() => Tick((x) => x + 1), 30000)
    window.addEventListener('keydown', key)
    window.addEventListener('online', on)
    window.addEventListener('offline', on)
    return () => {
      clearInterval(t)
      window.removeEventListener('keydown', key)
      window.removeEventListener('online', on)
      window.removeEventListener('offline', on)
    }
  }, [])
  useEffect(() => {
    document.title = p.brand
    document.body.dataset.theme = p.theme
    document.body.classList.toggle('reduce', !!p.reduce)
    document.body.style.setProperty('--accent', p.accent || '')
  }, [p])
  function sound() {
    if (!p.volume) return
    try {
      let ctx = new AudioContext(),
        o = ctx.createOscillator(),
        g = ctx.createGain()
      o.frequency.value = 660
      g.gain.value = p.volume * (p.fx ?? 100) * 0.00001
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45)
      o.connect(g).connect(ctx.destination)
      o.start()
      o.stop(ctx.currentTime + 0.5)
      o.onended = () => ctx.close()
    } catch {}
  }
  async function commit(
    fn: (d: State) => void,
    msg = 'Saved',
    close = true,
    remember = true,
  ) {
    if (busy.current) return
    busy.current = true
    try {
      let d = structuredClone(s)
      fn(d)
      if (cloud && !navigator.onLine)
        throw Error('Reconnect to save changes in your cloud game.')
      if (cloud) await sync(s, d)
      else await save(d)
      let delta = balance(d) - balance(s)
      S(d)
      if (remember && !cloud) U(s)
      if (close) M('')
      if (delta > 0) sound()
      if (msg)
        notify(
          msg + (delta ? ' • ' + (delta > 0 ? '+' : '') + delta + ' XP' : ''),
        )
      return true
    } catch (err) {
      alert(err.message)
      return false
    } finally {
      busy.current = false
    }
  }
  function pref(key, value) {
    commit(
      (d) => {
        d.prefs[key] = value
      },
      '',
      false,
      false,
    )
  }
  function edit(a) {
    R(structuredClone(a))
    M('Edit')
  }
  function encounter(a) {
    R({ ...a })
    M('Encounter')
  }
  function mission(a) {
    return ['Exam', 'Boss'].includes(a.kind) ? encounter(a) : edit(a)
  }
  function landscape(a, inner) {
    return (
      <div
        className="landscape"
        style={{
          backgroundImage:
            'linear-gradient(90deg,#100919db,transparent 90%),url(/' +
            (p.fantasy ? 'scene' : 'real') +
            (a?.model ?? 7) +
            '.webp)',
        }}
      >
        <div>{inner}</div>
      </div>
    )
  }
  function destination(a) {
    let next =
      open
        .filter(
          (x) =>
            x.world === a.id && !blocked(x).length && x.status !== 'Blocked',
        )
        .sort(ordered)[0] || agenda.find((x) => x.world === a.id)
    return (
      <>
        {landscape(
          a,
          <>
            <span className="eyebrow">
              <Compass />
              World objective
            </span>
            <h3>{a.notes || a.title}</h3>
            {progress(a)}
          </>,
        )}
        <div className="mission">
          <Swords />
          <div>
            <small>{next ? 'Up next • ' + next.kind : 'Quest board'}</small>
            <b>{next ? label(next) : 'Choose a new objective'}</b>
          </div>
          <button
            className="push"
            onClick={() => (next ? mission(next) : add('Quest', a.id))}
          >
            {next ? 'View' : 'Add quest'} <ArrowRight />
          </button>
        </div>
      </>
    )
  }
  function add(
    kind = 'Quest',
    wid = w?.id || world || worlds[0]?.id,
    fields: any = {},
  ) {
    let base: any = {
      id: uid(),
      created: now(),
      title: '',
      kind,
      world: wid,
      quest: actionable.includes(kind),
      status: 'Available',
      priority: p.priority || 'Normal',
      difficulty: ['Exam', 'Boss'].includes(kind)
        ? 'Boss'
        : kind === 'Milestone'
          ? 'Milestone'
          : 'Standard',
      duration: p.duration,
      verification: 'Confirmed',
      ...fields,
    }
    if (kind === 'World')
      base = {
        id: base.id,
        created: now(),
        kind,
        title: '',
        model: 7,
        x: 50,
        y: 72,
        color: '#e9c7ff',
        campaign: p.campaign,
        method: 'All quests',
        thresholds: '0,1,25,50,80,100',
        stageNames: stages.join('|'),
        categories: '',
      }
    if (kind === 'Campaign')
      base = { id: base.id, created: now(), kind, title: '' }
    if (kind === 'Journal') {
      delete base.world
      base.campaign = p.campaign
      base.date = today
    }
    edit(base)
  }
  function write(d, a) {
    let prev = d.rows.find((x) => x.id === a.id)
    if (a.date) interval(a, p.zone)
    if (
      prev &&
      ['Rules', 'Rulebook', 'Prototype', 'Card', 'Packaging'].includes(
        a.kind,
      ) &&
      JSON.stringify(prev) !== JSON.stringify(a)
    ) {
      const { file, image, versions, ...snapshot } = prev
      a.versions = [snapshot, ...(versions || [])].slice(0, 50)
    }
    if (a.kind === 'World') {
      if (a.expression)
        formula(a.expression, { done: 1, total: 1, value: 1, target: 1 })
      let values = a.thresholds.split(',').map(Number)
      if (
        values[0] !== 0 ||
        values.some(
          (v, i) => !Number.isFinite(v) || v > 100 || (i && v <= values[i - 1]),
        ) ||
        values.length !== split(a.stageNames).length
      )
        throw Error(
          'Use ascending thresholds from 0 to 100 and one name per threshold',
        )
      if ([a.x, a.y].some((v) => v < 0 || v > 100))
        throw Error('Positions must be within 0–100')
    }
    if (a.kind === 'Campaign' && a.start > a.date)
      throw Error('Check campaign dates')
    if (a.kind === 'Lecture' && !a.parent) throw Error('Choose a course first')
    if (a.kind === 'Aggregate' && a.total && +a.value > +a.total)
      throw Error('Count exceeds plan')
    if (a.kind === 'Payment' || a.kind === 'Expense' || a.kind === 'Invoice') {
      if (!/^[A-Za-z]{3}$/.test(a.currency || '') || !a.amount)
        throw Error('Enter a positive value and three-letter currency code')
      a.currency = a.currency.toUpperCase()
    }
    if (
      a.kind === 'World' &&
      a.method === 'Target' &&
      (!(a.total > 0) || a.value == null || a.value === '')
    )
      throw Error('Enter current progress and a positive target')
    if (a.quest && !a.world) throw Error('Create a world first')
    if (
      prev &&
      prev.world !== a.world &&
      (prev.grant || descendants(all, a.id).size > 1)
    )
      throw Error('Undo rewards and move child records first')
    if (a.kind === 'Experiment') {
      if (a.phase === 'Failed') a.status = 'Failed'
      else if (a.phase === 'Completed' && prev?.phase !== a.phase)
        a.status = 'Completed'
      else if (
        prev?.phase === 'Completed' &&
        a.phase !== 'Completed' &&
        a.status === 'Completed'
      )
        a.status = 'Available'
      else if (done(a)) a.phase = 'Completed'
      else if (a.phase === 'Completed') a.phase = 'Planned'
    }
    if (
      a.kind === 'Episode' &&
      prev?.phase === 'Published' &&
      a.phase !== 'Published' &&
      done(a)
    )
      a.status = 'Available'
    if (
      a.kind === 'Episode' &&
      a.phase === 'Published' &&
      prev?.phase !== a.phase
    )
      a.status = 'Completed'
    if (
      a.quest &&
      done(a) &&
      !prev?.completed &&
      ['Boss', 'Exam', 'Prototype', 'Launch', 'Production'].includes(a.kind) &&
      !confirm('Confirm this real-life milestone has been achieved?')
    )
      throw Error('Completion cancelled')
    if (a.checks?.some((x) => !x.checked) && done(a) && !prev?.completed)
      throw Error('Finish the checklist first')
    update(d, a)
    if (
      a.repeat &&
      (!a.until || nextDate(a) <= a.until) &&
      a.date &&
      done(a) &&
      !prev?.completed &&
      !d.rows.some((x) => x.from === a.id)
    ) {
      let next = {
        ...a,
        id: uid(),
        from: a.id,
        status: 'Available',
        date: nextDate(a),
        anchor: a.anchor || Number(a.date.slice(-2)),
        created: now(),
        checks: a.checks?.map((c) => ({ ...c, checked: false })),
        outcome: '',
        phase: '',
      }
      update(d, next, 'Scheduled')
    }
  }
  function finish(a) {
    if (!done(a) && ['Boss', 'Exam'].includes(a.kind)) return encounter(a)
    if (
      !done(a) &&
      (a.checks?.some((x) => !x.checked) || a.status === 'Blocked')
    )
      return edit({ ...a, status: 'Completed' })
    if (!done(a) && blocked(a).length)
      return alert('Blocked by ' + blocked(a).join(', '))
    commit(
      (d) =>
        write(d, {
          ...a,
          status: done(a) ? 'Available' : 'Completed',
          phase:
            done(a) && ['Published', 'Completed'].includes(a.phase)
              ? ''
              : a.phase,
        }),
      done(a) ? 'Completion reversed' : 'Quest complete',
    )
  }
  function bin(a, action) {
    let ids = descendants(all, a.id),
      linked = all.filter((x) => ids.has(x.id) && x.id !== a.id)
    if (a.id === p.campaign) return alert('Switch campaigns first')
    if (
      action === 'Restore' &&
      [a.parent, a.world, a.campaign].some((id) => find(id)?.bin)
    )
      return alert('Restore the parent first')
    if (
      action === 'Erase' &&
      all.some((x) => !ids.has(x.id) && x.deps?.some((id) => ids.has(id)))
    )
      return alert('Remove external prerequisites first')
    if (
      !confirm(
        action +
          ' “' +
          a.title +
          '”' +
          (linked.length
            ? ' with ' +
              linked.length +
              ' records including ' +
              linked
                .slice(0, 5)
                .map((x) => x.title)
                .join(', ')
            : '') +
          '?' +
          (action === 'Erase' ? ' Permanent deletion.' : ''),
      )
    )
      return
    commit(
      (d) => {
        if (action === 'Erase') d.rows = d.rows.filter((x) => !ids.has(x.id))
        else
          for (let b of [...d.rows])
            if (
              ids.has(b.id) &&
              (action === 'Restore'
                ? b.binRoot === a.id
                : !b.bin || action === 'Trash')
            )
              update(
                d,
                {
                  ...b,
                  bin: action === 'Restore' ? '' : action,
                  binRoot: action === 'Restore' ? '' : a.id,
                },
                action,
              )
      },
      action + ' • ' + a.title,
    ).then((ok) => {
      if (ok && a.id === page) go('World Map')
    })
  }
  function duplicate(a) {
    if (a.kind === 'World')
      return edit({
        ...a,
        id: uid(),
        created: now(),
        title: a.title + ' copy',
        x: 50,
        y: 70,
        source: '',
        snapshot: '',
        imported: '',
      })
    add(a.kind === 'Template' ? 'Quest' : a.kind, a.world, {
      ...a,
      kind: a.kind === 'Template' ? 'Quest' : a.kind,
      id: uid(),
      quest: a.kind === 'Template' || a.quest,
      created: now(),
      title: a.title + ' copy',
      source: '',
      historical: false,
      imported: '',
      snapshot: '',
      status: 'Available',
      phase: '',
      completed: null,
      grant: null,
      bin: '',
      checks: a.checks?.map((x) => ({ ...x, checked: false })),
    })
  }
  function field(k, label?, type?, list?, extra = {}) {
    return <Field key={k} {...{ r, set: R, k, label, type, list, ...extra }} />
  }
  function form() {
    let a = find(r.id),
      rw = find(r.world),
      kind = r.kind,
      isWorld = kind === 'World',
      special = [
        'World',
        'Campaign',
        'Journal',
        'Snapshot',
        'Aggregate',
      ].includes(kind)
    let extras: any = {
      University: 'Program|Country|Funding|Fees|Supervisor|Contact|Decision',
      Experiment: 'Hypothesis|Configuration|Model|Dataset|Metrics|Results',
      Exam: 'Grade',
      Measurement: 'Weight|Fat',
      Workout: 'Exercise|Sets|Reps|Load',
      Episode: 'Script|Published link|Views',
      Prototype: 'Version|Materials|Feedback',
      Client: 'Contact|Expected|Currency',
      Payment: 'Amount|Currency',
      Expense: 'Amount|Currency',
      Invoice: 'Amount|Currency',
      Skill: 'XP required|Icon',
      Achievement: 'Count|Reward title',
      Aggregate: 'Value|Total',
    }
    let links = all.filter(
      (b) =>
        active(b) &&
        b.world === r.world &&
        b.id !== r.id &&
        (!['Lecture', 'Exam'].includes(kind) || b.kind === 'Course'),
    )
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault()
          commit((d) => write(d, { ...r })).then((ok) => {
            if (ok && kind === 'Campaign' && !a) go('Settings')
          })
        }}
      >
        <span className="eyebrow">
          {a ? 'Edit' : 'New'} • {rw?.title || p.brand}
        </span>
        <h2>{kind}</h2>
        {r.versions?.length > 0 && (
          <details>
            <summary>Version history</summary>
            {r.versions.map((x, i) => (
              <button
                key={i}
                type="button"
                onClick={() =>
                  R({
                    ...x,
                    versions: r.versions,
                    file: r.file,
                    image: r.image,
                  })
                }
              >
                Preview {x.title} · {x.modified || x.created}
              </button>
            ))}
          </details>
        )}
        <div className="fields">
          {field('title', 'Title', 'text', null, {
            required: true,
            wide: true,
          })}
          {isWorld ? (
            <>
              {field('skill', 'Skill')}
              {field('importance', 'Campaign weight', 'number', null, {
                min: 0,
              })}
              {field('color', 'Color', 'color')}
              {field(
                'model',
                'Island & icon',
                '',
                names.map((title, id) => ({ title, id })),
              )}
              {field(
                'method',
                'Progress based on',
                '',
                Array.from(
                  new Set([
                    'All quests',
                    'Target',
                    'Milestone',
                    ...categories(r),
                  ]),
                ),
              )}
              {r.method === 'Target' && (
                <>
                  {field('value', 'Current', 'number')}
                  {field('total', 'Target', 'number')}
                </>
              )}
              {field('x', 'Horizontal %', 'number')}
              {field('y', 'Vertical %', 'number')}
              {field('categories', 'Record types • separate with |', 'area')}
              {field('pipeline', 'Custom stages • separate with |', 'area')}
              {field(
                'expression',
                'Optional % formula • e.g. done / total * 100',
                'text',
                null,
                { wide: true },
              )}
              {field('thresholds', 'Stage thresholds %')}
              {field('stageNames', 'Stage names • separate with |')}
              {fileInput(r, R)}
            </>
          ) : (
            <>
              {!special && (
                <>
                  <label>
                    World
                    <select
                      value={r.world || ''}
                      required
                      onChange={(e) =>
                        R({ ...r, world: e.target.value, parent: '', deps: [] })
                      }
                    >
                      {opts(worlds)}
                    </select>
                  </label>
                  {!a ? (
                    <label>
                      Record type
                      <select
                        value={kind}
                        onChange={(e) => {
                          let k = e.target.value
                          R({
                            ...r,
                            kind: k,
                            quest: actionable.includes(k),
                            parent: '',
                            difficulty: ['Boss', 'Exam'].includes(k)
                              ? 'Boss'
                              : 'Standard',
                          })
                        }}
                      >
                        {opts(categories(rw))}
                      </select>
                    </label>
                  ) : (
                    field('quest', 'Track as quest', 'checkbox')
                  )}
                  {!a && field('quest', 'Track as quest', 'checkbox')}
                  {field(
                    'parent',
                    kind === 'Lecture' ? 'Course' : 'Linked parent',
                    '',
                    [
                      { id: '', title: 'None' },
                      ...links.map((b) => ({
                        id: b.id,
                        title: b.kind + ' • ' + b.title,
                      })),
                    ],
                  )}
                  {rw?.pipeline &&
                    field('phase', 'Pipeline', '', ['', ...split(rw.pipeline)])}
                  {field(
                    'status',
                    'Status',
                    '',
                    Array.from(new Set([...statuses, ...split(p.statuses)])),
                  )}
                  {field('priority', 'Priority', '', ['Normal', 'High', 'Low'])}
                  {kind === 'Milestone' &&
                    field('points', 'Weight', 'number', null, { min: 1 })}
                  {kind === 'Achievement' &&
                    field('match', 'Completed type', '', [
                      'All quests',
                      ...categories(rw),
                    ])}
                </>
              )}
              {!['Aggregate', 'Snapshot'].includes(kind) && (
                <>
                  {field(
                    'date',
                    kind === 'Campaign'
                      ? 'End date'
                      : kind === 'University'
                        ? 'Deadline'
                        : 'Date / due',
                    'date',
                    null,
                    { required: kind === 'Campaign' },
                  )}
                  {field('verification', 'Verification', '', [
                    'Confirmed',
                    'Proposed',
                    'Unverified',
                  ])}
                </>
              )}
              {kind === 'Campaign' &&
                field('start', 'Start date', 'date', null, { required: true })}
              {kind === 'University' && field('applied', 'Applied on', 'date')}
              {split(extras[kind]).map((k) =>
                field(
                  k.toLowerCase(),
                  k === 'Fat'
                    ? 'Body fat %'
                    : k === 'Weight'
                      ? 'Weight (kg)'
                      : k,
                  [
                    'Amount',
                    'Weight',
                    'Fat',
                    'Total',
                    'Value',
                    'Count',
                    'XP required',
                    'Expected',
                  ].includes(k)
                    ? 'number'
                    : k === 'Script'
                      ? 'area'
                      : 'text',
                  null,
                  { min: 0, wide: k === 'Script' },
                ),
              )}
              {['Boss', 'Exam'].includes(kind) &&
                field(
                  'outcome',
                  'Actual outcome • required to complete',
                  'area',
                  null,
                  { wide: true },
                )}
              {r.quest && (
                <>
                  {field('difficulty', 'Difficulty', '', difficulties)}
                  {field(
                    'reward',
                    'XP override • default ' +
                      reward(s, { ...r, reward: null }),
                    'number',
                    null,
                    { min: 0 },
                  )}
                </>
              )}
              {!special && (
                <>
                  {field('time', 'Start time', 'time')}
                  {field('end', 'End time', 'time')}
                  {field('zone', 'Event timezone (optional)')}
                  {field('location', 'Location')}
                  {r.quest && field('until', 'Repeat until', 'date')}
                  {['Team task', 'Experiment', 'Deliverable'].includes(kind) &&
                    field('assignee', 'Assignee')}
                </>
              )}
            </>
          )}
          {field(
            'notes',
            isWorld ? 'Objective' : 'Notes / completion criteria',
            'area',
            null,
            { wide: true },
          )}
          {!isWorld && (
            <>
              {field('tags', 'Tags')}
              {field('category', 'Category / quest type')}
              {(r.quest || kind === 'Skill') && (
                <details
                  className="wide"
                  open={!!r.checks?.length || !!blocked(r).length}
                >
                  <summary>Planning, prerequisites & checklist</summary>
                  <div className="fields">
                    {field('start', 'Start date', 'date')}
                    {field('duration', 'Estimated minutes', 'number', null, {
                      min: 0,
                    })}
                    {field('actual', 'Actual minutes', 'number', null, {
                      min: 0,
                    })}
                    {field('repeat', 'Repeat after completion', '', [
                      { id: '', title: 'Once' },
                      { id: '1', title: 'Daily' },
                      { id: '7', title: 'Weekly' },
                      { id: 'month', title: 'Monthly' },
                      { id: 'year', title: 'Yearly' },
                    ])}
                  </div>
                  <label>
                    Prerequisites
                    <select
                      multiple
                      value={r.deps || []}
                      onChange={(e) =>
                        R({
                          ...r,
                          deps: Array.from(
                            e.target.selectedOptions,
                            (o) => o.value,
                          ),
                        })
                      }
                    >
                      {opts(
                        rows
                          .filter(
                            (b) =>
                              b.id !== r.id &&
                              (b.quest ||
                                (kind === 'Skill' &&
                                  b.kind === 'Skill' &&
                                  b.world === r.world)),
                          )
                          .map((b) => ({ id: b.id, title: label(b) })),
                      )}
                    </select>
                  </label>
                  {r.checks?.map((c, i) => (
                    <div className="line" key={i}>
                      <input
                        type="checkbox"
                        checked={c.checked}
                        onChange={() => {
                          c.checked = !c.checked
                          R({ ...r })
                        }}
                      />
                      <input
                        value={c.text}
                        onChange={(e) => {
                          c.text = e.target.value
                          R({ ...r })
                        }}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          R({ ...r, checks: r.checks.filter((x) => x !== c) })
                        }
                      >
                        <X />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      R({
                        ...r,
                        checks: [
                          ...(r.checks || []),
                          { checked: false, text: '' },
                        ],
                      })
                    }
                  >
                    + Checklist step
                  </button>
                </details>
              )}
              {fileInput(r, R, 'file')}
            </>
          )}
          <details className="wide">
            <summary>Custom fields</summary>
            {r.custom?.map((c, i) => (
              <div className="line" key={i}>
                {['name', 'value'].map((k) => (
                  <input
                    key={k}
                    placeholder={k}
                    value={c[k]}
                    onChange={(e) => {
                      c[k] = e.target.value
                      R({ ...r })
                    }}
                  />
                ))}
                <button
                  type="button"
                  onClick={() =>
                    R({ ...r, custom: r.custom.filter((x) => x !== c) })
                  }
                >
                  <X />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => R({ ...r, custom: [...(r.custom || []), {}] })}
            >
              + Field
            </button>
          </details>
        </div>
        {a && (
          <p>
            {a.source &&
              a.source + ' • ' + a.snapshot + ' • Imported ' + a.imported}{' '}
            Updated {a.modified}
            {a.completed && ' • Completed ' + a.completed}
          </p>
        )}
        <div className="line sticky">
          {a && (
            <>
              <button
                type="button"
                title="Archive"
                onClick={() => bin(a, 'Archive')}
              >
                <Archive />
              </button>
              <button
                type="button"
                title="Trash"
                onClick={() => bin(a, 'Trash')}
              >
                <Trash2 />
              </button>
              <button
                type="button"
                title="Duplicate"
                onClick={() => duplicate(a)}
              >
                <Copy />
              </button>
            </>
          )}
          <button className="primary push">Save {kind.toLowerCase()}</button>
        </div>
      </form>
    )
  }

  function drop(fn) {
    return {
      onDragOver: (e) => e.preventDefault(),
      onDrop: (e) => {
        e.preventDefault()
        let a = find(e.dataTransfer.getData('text/plain'))
        if (a) fn(a)
      },
    }
  }
  function row(a: Row) {
    let color = find(a.world)?.color || a.color,
      details = [
        a.kind === 'World' ? measure(a, rows).label : group(a),
        a.kind,
        a.phase,
        a.date && pretty(a.date),
        a.time,
        a.amount && a.amount + ' ' + a.currency,
        a.status && a.status !== 'Available' && a.status,
        a.priority === 'High' && 'High priority',
        a.duration && a.duration + ' min',
        blocked(a).length ? 'Needs ' + blocked(a).join(', ') : '',
      ].filter(Boolean)
    if (a.kind === 'Course') {
      let ls = rows.filter((b) => b.parent === a.id && b.kind === 'Lecture')
      details.push(ls.filter(done).length + ' / ' + ls.length + ' lectures')
    }
    if (a.kind === 'Skill')
      details.push(skillReady(s, a) ? 'Unlocked' : 'Locked')
    if (a.kind === 'Achievement')
      details.push(unlocked(a) ? 'Unlocked' : 'Locked')
    return (
      <div
        key={a.id}
        className={'record ' + (done(a) ? 'done' : '')}
        draggable
        onDragStart={(e) => e.dataTransfer.setData('text/plain', a.id)}
        {...drop((b) => {
          if (mode === 'List' && b.id !== a.id)
            commit(
              (d) => {
                let ix = d.rows.findIndex((x) => x.id === a.id)
                d.rows.splice(
                  ix,
                  0,
                  ...d.rows.splice(
                    d.rows.findIndex((x) => x.id === b.id),
                    1,
                  ),
                )
              },
              'Order saved',
              false,
            )
        })}
      >
        {editing && (
          <input
            type="checkbox"
            aria-label="Select"
            checked={selected.includes(a.id)}
            onChange={() =>
              B(
                selected.includes(a.id)
                  ? selected.filter((i) => i !== a.id)
                  : [...selected, a.id],
              )
            }
          />
        )}
        {a.quest ? (
          <button
            aria-label={done(a) ? 'Undo completion' : 'Complete quest'}
            className="circle"
            style={{ borderColor: color }}
            onClick={(e) => {
              if (e.detail < 2) finish(a)
            }}
          >
            {done(a) && <Check />}
          </button>
        ) : (
          <Diamond style={{ color }} />
        )}
        <button className="grow" onClick={() => mission(a)}>
          <b dir="auto">{label(a)}</b>
          <small>{details.join(' · ')}</small>
          {a.kind === 'Journal' && <p dir="auto">{a.notes}</p>}
        </button>
        {a.quest && (
          <span className="gold">
            {a.historical ? 'Imported' : (a.grant ?? reward(s, a)) + ' XP'}
          </span>
        )}
        {a.kind === 'World' && <button onClick={() => go(a.id)}>Enter</button>}
        {a.kind === 'Course' && (
          <button
            title="Add lecture"
            onClick={() => add('Lecture', a.world, { parent: a.id })}
          >
            <Plus />
          </button>
        )}
        {a.kind === 'Template' && (
          <button onClick={() => duplicate(a)}>Use</button>
        )}
      </div>
    )
  }
  function list(items: Row[], empty = 'No records yet') {
    return items.length ? items.map(row) : <p className="empty">{empty}</p>
  }
  function tabs(values, value, set) {
    return (
      <div className="tabs">
        {values.map((v) => (
          <button
            key={v}
            className={v === value ? 'active' : ''}
            onClick={() => set(v)}
          >
            {v}
          </button>
        ))}
      </div>
    )
  }
  function select(value, set, items, blank) {
    return (
      <select
        aria-label={blank}
        value={value}
        onChange={(e) => set(e.target.value)}
      >
        <option value="">{blank}</option>
        {opts(items)}
      </select>
    )
  }
  function match(a) {
    return (
      (!world || a.world === world) &&
      (!filter || a.kind === filter) &&
      (!status || a.status === status) &&
      [label(a), a.kind, a.notes, a.tags, a.phase, group(a)]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase())
    )
  }
  function browser(items: Row[]) {
    let shown = items.filter(match)
    if (mode === 'Timeline' || sort === 'Date') shown.sort(ordered)
    if (sort === 'Priority')
      shown.sort(
        (a, b) =>
          ['High', 'Normal', 'Low'].indexOf(a.priority) -
          ['High', 'Normal', 'Low'].indexOf(b.priority),
      )
    let phases = w?.pipeline && mode === 'Pipeline',
      key = phases ? 'phase' : 'status',
      columns = phases
        ? ['', ...split(w.pipeline)]
        : Array.from(new Set([...statuses, ...split(p.statuses)]))
    return (
      <>
        <div className="tools">
          <input
            placeholder="Filter records…"
            value={query}
            onChange={(e) => Q(e.target.value)}
          />
          {!w && select(world, W, worlds, 'All worlds')}
          {select(
            filter,
            F,
            Array.from(new Set(items.map((a) => a.kind))),
            'All types',
          )}
          {select(status, H, [...statuses, ...split(p.statuses)], 'Any status')}
          {select(sort, Sort, ['Date', 'Priority'], 'Sort')}
        </div>
        {tabs(
          [
            'List',
            'Board',
            ...(w?.pipeline ? ['Pipeline'] : []),
            'Timeline',
            'Compare',
          ],
          mode,
          V,
        )}
        {editing && (
          <div className="line">
            <button onClick={() => B(shown.map((x) => x.id))}>
              Select all
            </button>
            <button onClick={() => B([])}>Clear</button>
            <button
              disabled={!selected.length}
              onClick={() => {
                if (confirm('Set selected records to high priority?'))
                  commit((d) =>
                    shown
                      .filter((a) => selected.includes(a.id))
                      .forEach((a) => write(d, { ...a, priority: 'High' })),
                  )
              }}
            >
              Set high priority
            </button>
            <button
              disabled={!selected.length}
              onClick={() =>
                exportCSV(shown.filter((a) => selected.includes(a.id)))
              }
            >
              Export selected
            </button>
            <button
              onClick={() =>
                commit((d) => {
                  for (let a of shown)
                    if (selected.includes(a.id) && a.quest && !done(a))
                      write(d, { ...a, status: 'Completed' })
                }, 'Completed').then((ok) => ok && B([]))
              }
            >
              Complete selected quests
            </button>
          </div>
        )}
        {mode === 'Board' || phases ? (
          <div className="board">
            {columns.map((v) => (
              <section
                key={v}
                {...drop((a) => commit((d) => write(d, { ...a, [key]: v })))}
              >
                <h3>{v || 'Unassigned'}</h3>
                {list(
                  shown.filter(
                    (a) => (a[key] || (phases ? '' : 'Available')) === v,
                  ),
                  'Drop here',
                )}
              </section>
            ))}
          </div>
        ) : mode === 'Compare' ? (
          table(shown)
        ) : (
          list(shown)
        )}
      </>
    )
  }
  function table(items: Row[]) {
    let keys = Array.from(new Set(items.flatMap((a) => Object.keys(a)))).filter(
      (k) =>
        ![
          'file',
          'image',
          'world',
          'id',
          'parent',
          'campaign',
          'deps',
          'checks',
          'custom',
        ].includes(k),
    )
    return (
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {keys.map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((a) => (
              <tr key={a.id}>
                {keys.map((k) => (
                  <td key={k}>{String(a[k] ?? '—')}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }
  function stat(name, value) {
    return (
      <div className="stat" key={name}>
        <small>{name}</small>
        <strong>{value}</strong>
      </div>
    )
  }
  function progress(w) {
    let m = measure(w, rows)
    return (
      <div className="progress" key={w.id}>
        <button onClick={() => go(w.id)}>
          {w.title}{' '}
          <small>
            {w.method} · {m.name}
          </small>
        </button>
        <b>{m.label}</b>
        <meter
          min="0"
          max="100"
          value={m.percent || 0}
          style={{ '--bar': w.color } as any}
        />
      </div>
    )
  }
  function weighted() {
    let measured = worlds.filter(
        (a) => a.importance > 0 && measure(a, rows).percent !== null,
      ),
      weight = measured.reduce((v, a) => v + a.importance, 0)
    return (
      <p>
        Weighted campaign progress •{' '}
        {weight
          ? (
              measured.reduce(
                (v, a) => v + measure(a, rows).percent * a.importance,
                0,
              ) / weight
            ).toFixed(1) + '%'
          : 'Unmeasured'}
        . Only measured worlds with a positive campaign weight count (
        {measured.length} of {worlds.length}). Set weights in Edit world.
      </p>
    )
  }
  function summary(w) {
    let data = rows.filter((a) => a.world === w.id),
      by = (k) => data.filter((a) => a.kind === k),
      m = measure(w, rows),
      scan = by('Measurement').sort(ordered).at(-1)
    return (
      <>
        <div className="stats">
          {m.percent !== null &&
            stat(w.method, m.n + ' / ' + m.total + ' • ' + m.label)}
          {by('Aggregate')
            .filter((a) => a.title !== w.method)
            .map((a) =>
              stat(
                a.title,
                a.total
                  ? measure({ ...w, method: a.title }, rows).n +
                      ' / ' +
                      measure({ ...w, method: a.title }, rows).total
                  : a.value + ' at import',
              ),
            )}
          {scan &&
            stat(
              'Latest scan • ' + pretty(scan.date),
              (scan.weight ?? '—') + ' kg • ' + (scan.fat ?? '—') + '%',
            )}
          {by('University').length > 0 &&
            stat(
              'Applications with submission date',
              by('University').filter((a) => a.applied).length,
            )}
          {stat('World XP', balance(s, w.id))}
          {stat('Development', m.name)}
        </div>
        {Array.from(
          new Set(data.filter((a) => a.currency).map((a) => a.currency)),
        ).map((c) => {
          let sum = (k, key = 'amount') =>
              by(k)
                .filter((a) => a.currency === c)
                .reduce((v, a) => v + Number(a[key] || 0), 0),
            paid = sum('Payment'),
            cost = sum('Expense')
          return (
            <div className="stats" key={c}>
              {stat(c + ' expected', sum('Client', 'expected'))}
              {stat('Invoiced', sum('Invoice'))}
              {stat('Received', paid)}
              {stat('Expenses', cost)}
              {stat('Profit • ' + c, +(paid - cost).toFixed(2))}
            </div>
          )
        })}
        {by('Measurement').length > 1 &&
          by('Measurement')
            .sort(ordered)
            .map((a) => (
              <div key={a.id}>
                {a.date}{' '}
                <meter
                  value={+a.weight || 0}
                  max={Math.max(
                    ...by('Measurement').map((b) => +b.weight || 0),
                  )}
                />{' '}
                {a.weight} kg
              </div>
            ))}
      </>
    )
  }
  function calendar() {
    let items = rows
      .filter((a) => a.date && (!world || world === a.world))
      .sort(ordered)
    let start = mode === 'Month' ? day.slice(0, 8) + '01' : day
    if (['Month', 'Week'].includes(mode))
      start = shift(start, -parse(start).getUTCDay())
    function change(n) {
      let d = parse(day)
      if (mode === 'Year') d.setUTCFullYear(d.getUTCFullYear() + n)
      else if (mode === 'Month') {
        d.setUTCDate(1)
        d.setUTCMonth(d.getUTCMonth() + n)
      } else d.setUTCDate(d.getUTCDate() + n * (mode === 'Week' ? 7 : 1))
      D(dateKey(d))
    }
    return (
      <>
        {tabs(['Day', 'Week', 'Month', 'Year', 'Timeline'], mode, V)}
        {conflicts(items, p.zone).map(([a, b]) => (
          <button key={a.id + b.id} onClick={() => edit(b)}>
            Overlap · {a.date} · {a.title} / {b.title}
          </button>
        ))}
        <div className="tools">
          <button onClick={() => change(-1)}>
            <ChevronLeft />
          </button>
          <h3>{pretty(day, { month: 'long', year: 'numeric' })}</h3>
          <button onClick={() => change(1)}>
            <ChevronRight />
          </button>
          <button onClick={() => D(today)}>Today</button>
          <input type="date" value={day} onChange={(e) => D(e.target.value)} />
          {select(world, W, worlds, 'All worlds')}
        </div>
        {mode === 'Timeline' ? (
          list(items)
        ) : mode === 'Year' ? (
          <div className="grid">
            {Array.from({ length: 12 }, (_, i) => {
              let d = day.slice(0, 4) + '-' + String(i + 1).padStart(2, '0')
              return (
                <button
                  className="card"
                  key={d}
                  onClick={() => {
                    D(d + '-01')
                    V('Month')
                  }}
                >
                  {pretty(d + '-01', { month: 'long' })} •{' '}
                  {items.filter((a) => a.date.startsWith(d)).length}
                </button>
              )
            })}
          </div>
        ) : mode === 'Day' ? (
          <>
            <h3>{pretty(day)}</h3>
            {list(items.filter((a) => a.date === day))}
            <h3>Drag a quest to schedule</h3>
            <div className="grid">
              <section>{list(open.filter((a) => a.date !== day))}</section>
              <section>
                {Array.from({ length: 24 }, (_, i) => {
                  let t = String(i).padStart(2, '0') + ':00',
                    block = items.filter(
                      (a) =>
                        a.date === day && a.time?.slice(0, 2) === t.slice(0, 2),
                    )
                  return (
                    <div
                      className="card"
                      key={t}
                      {...drop((a) =>
                        commit((d) => write(d, { ...a, date: day, time: t })),
                      )}
                    >
                      {t}
                      {block.map(row)}
                    </div>
                  )
                })}
              </section>
            </div>
          </>
        ) : (
          <div className="calendar">
            {split('Sun|Mon|Tue|Wed|Thu|Fri|Sat').map((v) => (
              <small key={v}>{v}</small>
            ))}
            {Array.from({ length: mode === 'Week' ? 7 : 42 }, (_, i) => {
              let d = shift(start, i)
              return (
                <div
                  key={d}
                  className={d === today ? 'today' : ''}
                  {...drop((a) => commit((db) => write(db, { ...a, date: d })))}
                >
                  <button
                    onClick={() => {
                      D(d)
                      V('Day')
                    }}
                  >
                    {+d.slice(-2)}
                  </button>
                  {items
                    .filter((a) => a.date === d)
                    .map((a) => (
                      <button
                        key={a.id}
                        title={label(a)}
                        onClick={() => edit(a)}
                        style={{
                          borderLeft: '2px solid ' + find(a.world)?.color,
                        }}
                      >
                        {a.verification === 'Proposed' ? 'Proposed · ' : ''}
                        {a.title}
                      </button>
                    ))}
                </div>
              )
            })}
          </div>
        )}
      </>
    )
  }
  function unlocked(a) {
    return (
      rows.filter(
        (x) =>
          x.world === a.world &&
          done(x) &&
          (a.match === 'All quests' ? x.quest : x.kind === a.match),
      ).length >= (+a.count || 1)
    )
  }
  let badges = [
    ['First quest', quests.some((a) => done(a) && !a.historical)],
    [
      'Course prepared',
      rows.some((a) => {
        let b = rows.filter((x) => x.parent === a.id && x.kind === 'Lecture')
        return a.kind === 'Course' && b.length && b.every(done)
      }),
    ],
    [
      'Confirmed exam',
      rows.some(
        (a) => a.kind === 'Exam' && done(a) && a.verification === 'Confirmed',
      ),
    ],
    [
      'Application submitted',
      rows.some((a) => a.kind === 'University' && a.applied),
    ],
    ['First payment', rows.some((a) => a.kind === 'Payment' && a.amount > 0)],
    ...['Experiment', 'Workout', 'Milestone'].map((k) => [
      'First ' + k,
      rows.some((a) => a.kind === k && done(a)),
    ]),
    [
      'Published episode',
      rows.some(
        (a) =>
          (a.kind === 'Episode' && a.phase === 'Published') ||
          (a.kind === 'Aggregate' && a.title === 'Published' && +a.value > 0),
      ),
    ],
    ...rows
      .filter((a) => a.kind === 'Achievement')
      .map((a) => [a.title, unlocked(a)]),
  ]
  function profile() {
    return (
      <div className="profile">
        <img
          src={avatar}
          style={{
            borderColor: p.frame,
            boxShadow: p.frame ? '0 0 22px ' + p.frame : '',
          }}
        />
        <div>
          <h3>{p.name}</h3>
          <small>{p.title || p.profile}</small>
          <p>
            Level {l} • {balance(s)} XP • {cap - xp} XP to advance
          </p>
          <meter value={xp} max={cap} />
        </div>
      </div>
    )
  }
  function dashboard() {
    let n =
      (parse(today).getTime() - parse(campaign.start).getTime()) / 86400000 + 1
    let widgets: any = {
      'Next action': (
        <>
          {suggest ? (
            <>
              {row(suggest)}
              <p>
                Earliest available deadline, then priority. Blocked quests and
                estimates over your available time are excluded.
              </p>
            </>
          ) : (
            <p>No available quests</p>
          )}
          <Timer minutes={p.minutes} />
        </>
      ),
      Today: list(
        quests.filter((a) => a.date === today),
        'Nothing scheduled for today',
      ),
      Deadlines: list(agenda.slice(0, 6)),
      Worlds: worlds.map(progress),
      Character: profile(),
      Achievements: badges
        .filter((b) => b[1])
        .map(([t]) => <p key={String(t)}>✧ {t}</p>),
      Chronicle: list(rows.filter((a) => a.kind === 'Journal').slice(-3)),
      Overdue: list(open.filter((a) => a.date && a.date < today)),
      Review: (
        <>
          <p>
            {
              quests.filter(
                (a) =>
                  a.completed &&
                  new Intl.DateTimeFormat('sv-SE', { timeZone: p.zone }).format(
                    new Date(a.completed),
                  ) === today,
              ).length
            }{' '}
            completed today • {open.length} open
          </p>
          <button onClick={() => add('Journal')}>Write reflection</button>
        </>
      ),
    }
    return (
      <>
        <div className="line">
          <p>
            {n < 1
              ? 1 - n + ' days until launch'
              : today > campaign.date
                ? 'Campaign ended'
                : 'Campaign day ' + n}{' '}
            • {p.available ? p.available + ' minutes available' : p.zone}
          </p>
          <button
            onClick={() => {
              R({
                ...p,
                layoutName: 'Default',
                layout: p.layout || Object.keys(widgets).join('|'),
              })
              M('Layout')
            }}
          >
            Layout
          </button>
        </div>
        <div className="tools">
          {Object.entries(p.layouts || {}).map(([title, value]: any) => (
            <button
              key={title}
              onClick={() => commit((d) => Object.assign(d.prefs, value))}
            >
              {title}
            </button>
          ))}
        </div>
        <div
          className="grid"
          style={{
            gridTemplateColumns:
              'repeat(auto-fit,minmax(min(' +
              Math.round(900 / (p.columns || 2)) +
              'px,100%),1fr))',
          }}
        >
          {(p.layout ? split(p.layout) : Object.keys(widgets))
            .filter((t) => widgets[t])
            .map((t) => (
              <section className="card resizable" key={t}>
                <h3>{t}</h3>
                {widgets[t]}
              </section>
            ))}
        </div>
      </>
    )
  }
  function ledger() {
    return (
      <>
        {[...s.ledger].reverse().map((x) => (
          <p key={x.id}>
            {x.at.slice(0, 10)} • {x.reason} • {x.amount} XP
          </p>
        ))}
        {!s.ledger.length && (
          <p>
            No XP transactions yet. Imported completions earn no XP by default.
          </p>
        )}
      </>
    )
  }
  function preferences() {
    R(structuredClone(p))
    M('Preferences')
  }
  function dataCenter() {
    return (
      <>
        <h3>Data & recovery</h3>
        {cloud ? (
          <div className="tools">
            <button onClick={logout}>Sign out</button>
            <button
              onClick={async () => {
                if (
                  prompt(
                    'Permanently delete all game records? Type DELETE GAME',
                  ) === 'DELETE GAME'
                ) {
                  await request('/api/game', 'DELETE', {
                    confirm: 'DELETE GAME',
                  })
                  await logout()
                }
              }}
            >
              Delete cloud game
            </button>
          </div>
        ) : (
          <p>
            Local-only profile. Anyone with access to this browser profile can
            open it.
            {import.meta.env.VITE_STATIC_ONLY !== 'true' && <> <button onClick={login}>Continue with Google</button> Your cloud game opens separately.</>}
          </p>
        )}
        <p>
          {cloud ? 'Neon • Google account' : 'Local IndexedDB'} •{' '}
          {online ? 'Online' : 'Offline'} • Last saved{' '}
          {p.saved || 'initial snapshot'}
        </p>
        <div className="tools">
          <button onClick={() => download(JSON.stringify(s), 'progress.json')}>
            JSON backup
          </button>
          <button
            onClick={async () => {
              if (cloud)
                return alert(
                  'Previous local saves are available only in local mode',
                )
              let prior = await previous()
              if (!prior) return alert('No previous save')
              download(JSON.stringify(prior), 'progress-previous.json')
            }}
          >
            Previous save
          </button>
          <button onClick={() => exportCSV(rows)}>CSV export</button>
          <button onClick={ics}>Calendar ICS</button>
          <button onClick={() => window.print()}>Print</button>
          <button onClick={() => M('Review')}>Import review</button>
        </div>
        <div className="fields">
          <label>
            Restore backup
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                let file = e.target.files[0]
                if (!file) return
                try {
                  if (cloud)
                    return alert(
                      'Use the verified owner migration for cloud imports.',
                    )
                  let data = JSON.parse(await file.text())
                  validate(data)
                  if (
                    confirm(
                      'Replace all records with ' +
                        data.rows.length +
                        ' backup records?',
                    )
                  )
                    commit(
                      (d) => Object.assign(d, data, { rev: d.rev }),
                      'Backup restored',
                    ).then((ok) => ok && go('World Map'))
                } catch {
                  alert('Invalid backup')
                }
              }}
            />
          </label>
          <label>
            Import CSV
            <input
              type="file"
              accept=".csv"
              onChange={async (e) => {
                let file = e.target.files[0]
                if (!file) return
                let result = Papa.parse<any>(await file.text(), {
                  header: true,
                  skipEmptyLines: true,
                })
                if (result.errors.length || !result.data.length)
                  return alert('Invalid CSV')
                C(result.data)
                R({ world: worlds[0]?.id, title: 'title', date: 'date' })
                M('Import')
              }}
            />
          </label>
        </div>
        <h3>Archive & trash</h3>
        {all
          .filter((a) => a.bin && a.binRoot === a.id)
          .map((a) => (
            <div key={a.id} className="line">
              <b>
                {a.title} • {a.bin}
              </b>
              <button onClick={() => bin(a, 'Restore')}>Restore</button>
              {a.bin === 'Trash' ? (
                <button onClick={() => bin(a, 'Erase')}>Erase</button>
              ) : (
                <button onClick={() => bin(a, 'Trash')}>Trash</button>
              )}
            </div>
          ))}
        <details>
          <summary>Activity history</summary>
          {s.log.map((x, i) => (
            <p key={i}>
              {x.at} • {x.text}
            </p>
          ))}
        </details>
      </>
    )
  }
  function exportCSV(items) {
    download(
      Papa.unparse(
        items.map(({ image, file, ...a }) => ({ ...a, world: group(a) })),
        {
          columns: Array.from(
            new Set<string>(items.flatMap((a) => Object.keys(a))),
          ).filter((k) => !['file', 'image'].includes(k)),
          escapeFormulae: true,
        },
      ),
      'progress.csv',
    )
  }
  function ics() {
    let dates = rows
      .filter((a) => a.date)
      .map((a) => {
        let date = a.date.replaceAll('-', ''),
          time = (t) =>
            ';TZID=' + p.zone + ':' + date + 'T' + t.replace(':', '') + '00'
        return [
          'BEGIN:VEVENT',
          'UID:' + a.id + '@progress',
          'DTSTAMP:' + now().replace(/[-:]/g, '').split('.')[0] + 'Z',
          'DTSTART' + (a.time ? time(a.time) : ';VALUE=DATE:' + date),
          ...(a.end && a.time ? ['DTEND' + time(a.end)] : []),
          'SUMMARY:' +
            title(a)
              .replace(/[\r\n]/g, ' ')
              .replace(/([,;])/g, '\\$1'),
          'END:VEVENT',
        ].join('\r\n')
      })
    download(
      [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Progress//EN',
        ...dates,
        'END:VCALENDAR',
      ].join('\r\n'),
      'progress.ics',
    )
  }

  function content() {
    let heading =
      w?.title ||
      {
        Nexus: 'The Nexus',
        'World Map': 'Dashboard',
        Chronicle: 'The Chronicle',
      }[page] ||
      page
    return (
      <article>
        <div className="line">
          <div>
            <span className="eyebrow">
              {w ? w.skill || 'World' : campaign.title}
            </span>
            <h1>{heading}</h1>
          </div>
          {w ? (
            <>
              <button className="push" onClick={() => edit(w)}>
                <Pencil /> Edit world
              </button>
              <button
                onClick={() => exportCSV(rows.filter((a) => a.world === page))}
              >
                <Download />
              </button>
              <button
                className="primary"
                onClick={() => add(filter || split(w.categories)[0] || 'Quest')}
              >
                <Plus /> Add record
              </button>
            </>
          ) : (
            <button
              className="push primary"
              onClick={() =>
                page === 'Settings' || page === 'Character'
                  ? preferences()
                  : add(
                      page === 'Chronicle'
                        ? 'Journal'
                        : page === 'Calendar'
                          ? 'Event'
                          : page === 'Achievements'
                            ? 'Achievement'
                            : 'Quest',
                      undefined,
                      page === 'Calendar' ? { date: day } : {},
                    )
              }
            >
              <Plus />
              {['Settings', 'Character'].includes(page)
                ? 'Preferences'
                : page === 'Chronicle'
                  ? 'Write entry'
                  : page === 'Calendar'
                    ? 'Add event'
                    : page === 'Achievements'
                      ? 'Achievement'
                      : 'New quest'}
            </button>
          )}
        </div>
        {w ? (
          <>
            {destination(w)}
            <button onClick={() => M('Explore')}>
              <Box /> Enter building
            </button>
            {summary(w)}
            <Insights
              items={rows.filter((a) => a.world === w.id)}
              edit={edit}
              write={write}
              commit={commit}
            />
            <div className="tools">
              {split(w.categories)
                .slice(0, 5)
                .map((t) => (
                  <button key={t} onClick={() => add(t)}>
                    + {t}
                  </button>
                ))}
            </div>
            {browser(rows.filter((a) => a.world === page))}
          </>
        ) : (
          <>
            {page === 'World Map' && switcher()}
            {page === 'Nexus' && (
              <>
                {landscape(
                  null,
                  <>
                    <span className="eyebrow">Headquarters • Level {l}</span>
                    <h2>Welcome back, {p.name.split(' ')[0]}</h2>
                    <p>
                      {pretty(today, { dateStyle: 'full' })} •{' '}
                      {badges.filter((b) => b[1]).length} achievements
                    </p>
                  </>,
                )}
                <div className="portals">
                  {worlds.map((a) => (
                    <button key={a.id} onClick={() => go(a.id)}>
                      <img src={art(a)} />
                      {a.title}
                    </button>
                  ))}
                </div>
              </>
            )}
            {['Nexus', 'World Map'].includes(page) && dashboard()}
            {page === 'Quests' && browser(quests)}
            {page === 'Calendar' && calendar()}
            {page === 'Chronicle' && (
              <>
                <button
                  onClick={() =>
                    exportCSV(rows.filter((a) => a.kind === 'Journal'))
                  }
                >
                  Export journal
                </button>
                {browser(rows.filter((a) => a.kind === 'Journal'))}
                <h3>Campaign history</h3>
                {list(
                  quests.filter(
                    (a) =>
                      done(a) && ['Milestone', 'Boss', 'Exam'].includes(a.kind),
                  ),
                )}
              </>
            )}
            {page === 'Character' && (
              <>
                {profile()}
                <h3>Reward inventory</h3>
                <div className="tools">
                  {['#efca8e', '#c7c3ff', '#9eeacd', '#faabbc'].map(
                    (color, i) => (
                      <button
                        key={color}
                        disabled={i > badges.filter((b) => b[1]).length}
                        onClick={() => pref('frame', color)}
                      >
                        <Diamond style={{ color }} />
                        {['Gold', 'Moonstone', 'Jade', 'Rose'][i]}{' '}
                        {p.frame === color
                          ? '• Equipped'
                          : i > badges.filter((b) => b[1]).length
                            ? '• ' + i + ' achievements'
                            : ''}
                      </button>
                    ),
                  )}
                  {rows
                    .filter(
                      (a) =>
                        a.kind === 'Achievement' &&
                        a['reward title'] &&
                        unlocked(a),
                    )
                    .map((a) => (
                      <button
                        key={a.id}
                        onClick={() => pref('title', a['reward title'])}
                      >
                        Equip {a['reward title']}
                      </button>
                    ))}
                </div>
                <h3>Skills • game progression</h3>
                <button onClick={() => E(!editing)}>
                  {editing ? 'Finish positioning' : 'Position nodes'}
                </button>
                <div className="grid">
                  {worlds.map((a) => (
                    <section className="card" key={a.id}>
                      <h3>
                        {a.skill || a.title} · {balance(s, a.id)} XP
                      </h3>
                      <SkillTree
                        world={a}
                        s={s}
                        editing={editing}
                        edit={edit}
                        move={(a) => commit((d) => write(d, a))}
                        add={() => add('Skill', a.id)}
                      />
                    </section>
                  ))}
                </div>
                <h3>XP ledger</h3>
                {ledger()}
              </>
            )}
            {page === 'Achievements' && (
              <>
                <div className="grid">
                  {badges.map(([t, ok], i) => (
                    <section className="card line" key={i}>
                      {ok ? <Trophy className="gold" /> : <LockKeyhole />}
                      {t}
                      <small>{ok ? 'Unlocked' : 'Locked'}</small>
                    </section>
                  ))}
                </div>
                <h3>Custom achievements</h3>
                {list(rows.filter((a) => a.kind === 'Achievement'))}
              </>
            )}
            {page === 'Analytics' && (
              <>
                {weighted()}
                <div className="stats">
                  {stat('Total XP', balance(s))}
                  {stat('Open quests', open.length)}
                  {stat(
                    'Completed • including imported',
                    quests.filter(done).length,
                  )}
                </div>
                {worlds.map((a) => (
                  <section className="card" key={a.id}>
                    {progress(a)}
                    {summary(a)}
                  </section>
                ))}
                <button onClick={() => window.print()}>Print report</button>
              </>
            )}
            {page === 'Settings' && (
              <>
                {profile()}
                <h3>Campaigns</h3>
                <div className="tools">
                  <select
                    value={p.campaign}
                    onChange={(e) => pref('campaign', e.target.value)}
                  >
                    {opts(
                      all.filter((a) => active(a) && a.kind === 'Campaign'),
                    )}
                  </select>
                  <button onClick={() => edit(campaign)}>Edit campaign</button>
                  <button onClick={() => add('Campaign')}>+ Campaign</button>
                </div>
                <h3>Worlds</h3>
                <button
                  onClick={() =>
                    commit(
                      (d) =>
                        worlds.forEach((a, i) => {
                          let angle = (i * 2 * Math.PI) / worlds.length
                          write(d, {
                            ...a,
                            x: 50 + 39 * Math.sin(angle),
                            y: 50 - 33 * Math.cos(angle),
                          })
                        }),
                      'Worlds arranged',
                    )
                  }
                >
                  Auto arrange
                </button>
                <button onClick={() => add('World')}>+ New world</button>
                {list(worlds)}
                <h3>Game rules</h3>
                <div className="tools">
                  <button onClick={() => E(!editing)}>
                    Edit mode • {editing ? 'On' : 'Off'}
                  </button>
                  <button
                    onClick={() => {
                      R({})
                      M('Adjustment')
                    }}
                  >
                    Adjust XP
                  </button>
                  <button onClick={() => M('Review')}>Historical XP</button>
                  <button onClick={() => M('Guide')}>Guide</button>
                </div>
                {dataCenter()}
              </>
            )}
          </>
        )}
      </article>
    )
  }
  function switcher() {
    return (
      <div className="switch">
        {['3D', 'Models', '2D', 'Dashboard'].map((v, i) => {
          let I = [Compass, Box, MapIcon, LayoutDashboard][i]
          const label = ['Islands', '3D', '2D', 'Dashboard'][i]
          return (
            <button
              title={
                [
                  'Photorealistic islands',
                  'Modeled buildings',
                  'Lightweight map',
                  'Dashboard',
                ][i]
              }
              aria-pressed={p.view === v}
              key={v}
              className={p.view === v ? 'active' : ''}
              onClick={() => pref('view', v)}
            >
              <I />
              {label}
            </button>
          )
        })}
      </div>
    )
  }
  function dialogs() {
    if (modal === 'Edit') return form()
    if (modal === 'Encounter') {
      let local = rows.filter(
        (b) =>
          b.quest &&
          (r.deps?.includes(b.id) ||
            (r.parent &&
              r.kind === 'Exam' &&
              b.kind === 'Lecture' &&
              b.parent === r.parent)),
      )
      return (
        <>
          {landscape(
            find(r.world),
            <>
              <span className="eyebrow">
                <Swords /> Boss battle • {reward(s, r)} XP
              </span>
              <h3>{r.title}</h3>
              <p>
                {r.date && pretty(r.date, { dateStyle: 'long' })} {r.time} ·{' '}
                {r.verification}
              </p>
            </>,
          )}
          <h3>
            Preparation •{' '}
            {local.length
              ? local.filter(done).length + ' / ' + local.length
              : 'Unmeasured'}
          </h3>
          {local.length > 0 && (
            <meter value={local.filter(done).length} max={local.length} />
          )}
          <p>
            {r.notes ||
              'Preparation alone does not complete this battle. Record the real outcome separately.'}
          </p>
          <div className="tools">
            <button onClick={() => edit(r)}>Edit {r.kind.toLowerCase()}</button>
            {!done(r) && (
              <button
                className="primary"
                onClick={() => edit({ ...r, status: 'Completed' })}
              >
                Record outcome
              </button>
            )}
          </div>
          {list(local, 'Add prerequisites using Edit.')}
        </>
      )
    }
    if (modal === 'Search')
      return (
        <>
          <h2>Command palette</h2>
          {cloud && p.semantic && options.semantic && (
            <>
              <button
                disabled={!query.trim()}
                onClick={async () => {
                  try {
                    let result = await request('/api/search', 'POST', { query })
                    Matches(result.map((a) => a.id))
                    if (!result.length) alert('No indexed matches yet')
                  } catch (e) {
                    alert(e.message)
                  }
                }}
              >
                Find related records
              </button>
              {rows.filter((a) => matches.includes(a.id)).map(row)}
            </>
          )}
          <input
            autoFocus
            value={query}
            onChange={(e) => Q(e.target.value)}
            placeholder="Search quests, worlds and actions…"
          />
          <div className="tools">
            {[
              ...nav,
              'New quest',
              'Add lecture',
              'Log workout',
              'Add client',
              'Create episode',
            ]
              .filter((v) => v.toLowerCase().includes(query.toLowerCase()))
              .map((v, i) => (
                <button
                  key={v}
                  onClick={() => {
                    let k = v.split(' ').at(-1),
                      kind = k[0].toUpperCase() + k.slice(1)
                    nav.includes(v)
                      ? go(v)
                      : add(
                          kind,
                          worlds.find((a) => split(a.categories).includes(kind))
                            ?.id,
                        )
                  }}
                >
                  {v}
                </button>
              ))}
          </div>
          {worlds
            .filter((a) => a.title.toLowerCase().includes(query.toLowerCase()))
            .map((a) => (
              <button key={a.id} onClick={() => go(a.id)}>
                {a.title}
              </button>
            ))}
          {list(
            rows
              .filter(
                (a) =>
                  a.kind !== 'World' &&
                  [label(a), a.notes, a.kind]
                    .join(' ')
                    .toLowerCase()
                    .includes(query.toLowerCase()),
              )
              .slice(0, 60),
          )}
        </>
      )
    if (modal === 'Guide')
      return (
        <>
          <span className="eyebrow">{campaign.title}</span>
          <h2>Welcome back, {p.name.split(' ')[0]}</h2>
          <p>
            Explore the islands by dragging and zooming. Select a world to view
            its records. The Nexus helps you plan today.
          </p>
          <p>
            Check off a quest only after doing it in real life. XP changes your
            level and each world develops according to its goals. Select any
            record to edit it.
          </p>
          <p>
            Your progress saves automatically in this browser. Back it up in
            Settings before switching devices. The islands and adventurer are
            fictional. Location photos are illustrative. Upload your own photos
            in Preferences and Edit world.
          </p>
          <button className="primary" onClick={() => M('')}>
            Enter your world
          </button>
        </>
      )
    if (modal === 'Preferences')
      return (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            try {
              new Intl.DateTimeFormat('en', { timeZone: r.zone })
            } catch {
              return alert('Invalid timezone')
            }
            commit((d) => {
              d.log.unshift({
                at: now(),
                text:
                  'Preferences • XP ' +
                  r.xp.join(', ') +
                  ' • levels ' +
                  r.base +
                  ' + ' +
                  r.step,
              })
              d.prefs = r
            })
          }}
        >
          <h2>Preferences</h2>
          <div className="fields">
            {field('name', 'Player name', 'text', null, { required: true })}
            {field('brand', 'Game title')}
            {field('profile', 'Profile')}
            {field('title', 'Equipped title')}
            {field('zone', 'Timezone')}
            {field('theme', 'Theme', '', themes)}
            {field('accent', 'Accent', 'color')}
            {field('reduce', 'Reduce motion', 'checkbox')}
            {field('low', 'Low graphics', 'checkbox')}
            {field('lang', 'Language / اللغة', '', ['en', 'ar'])}
            {cloud &&
              options.semantic &&
              field(
                'semantic',
                'Share eligible text with configured embedding service',
                'checkbox',
              )}
            {field(
              'fantasy',
              'Use fantasy scenes instead of real photos',
              'checkbox',
            )}
            {fileInput(r, R)}
            {field('available', 'Available minutes', 'number', null, {
              min: 0,
            })}
            {field('minutes', 'Focus minutes', 'number', null, {
              min: 1,
              required: true,
            })}
            {field('duration', 'Default duration', 'number', null, { min: 0 })}
            {field('priority', 'Default priority', '', [
              'Normal',
              'High',
              'Low',
            ])}
            {field('statuses', 'Extra statuses • separate with |')}
            {field('navigation', 'Navigation order • ' + nav.join('|'), 'area')}
            {field('volume', 'Master volume', 'range')}
            {field('fx', 'Quest effects', 'range')}
            <h3 className="wide">Level & XP rules</h3>
            {field('base', 'First level XP', 'number', null, {
              required: true,
              min: 1,
            })}
            {field('step', 'Increase per level', 'number', null, {
              required: true,
              min: 0,
            })}
            {difficulties.map((v, i) => (
              <label key={v}>
                {v}
                <input
                  type="number"
                  min="0"
                  required
                  value={r.xp[i]}
                  onChange={(e) => {
                    let xp = r.xp.slice()
                    xp[i] = +e.target.value
                    R({ ...r, xp })
                  }}
                />
              </label>
            ))}
          </div>
          <button className="primary sticky">Save preferences</button>
        </form>
      )
    if (modal === 'Adjustment')
      return (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            commit((d) => {
              if (balance(d) + r.amount < 0)
                throw Error('Balance cannot be negative')
              d.ledger.push({ ...r, id: uid(), at: now() })
            })
          }}
        >
          <h2>Adjust XP</h2>
          {field('reason', 'Reason', 'text', null, { required: true })}
          {field('amount', 'Signed amount', 'number', null, { required: true })}
          <button>Apply</button>
        </form>
      )
    if (modal === 'Layout')
      return (
        <>
          <h2>Dashboard layout</h2>
          <p>
            Separate widgets with | and arrange them in display order. Available
            widgets include Next action, Today, Deadlines, Worlds, Character,
            Achievements, Chronicle, Overdue and Review.
          </p>
          {field('layoutName', 'Layout name')}
          {field('layout', 'Widgets', 'area')}
          {field('columns', 'Columns', '', [1, 2, 3])}
          <button
            onClick={() => {
              commit((d) => {
                d.prefs.layout = r.layout
                d.prefs.columns = Number(r.columns || 2)
                d.prefs.layouts = {
                  ...p.layouts,
                  [r.layoutName || 'Default']: {
                    layout: r.layout,
                    columns: d.prefs.columns,
                  },
                }
              })
              M('')
            }}
          >
            Save layout
          </button>
          <button
            onClick={() => {
              pref('layout', '')
              M('')
            }}
          >
            Reset
          </button>
        </>
      )
    if (modal === 'Review')
      return (
        <>
          <h2>Import review</h2>
          {all
            .filter((a) => a.kind === 'Snapshot' || a.kind === 'Aggregate')
            .map((a) => (
              <section key={a.id}>
                <p>{a.notes}</p>
                {row(a)}
              </section>
            ))}
          <p>
            Select a record to reconcile it. Imported research totals are
            planned capacity. Completed detailed runs count toward that
            capacity. Reduce the imported completed count when replacing a
            summary with details.
          </p>
          <p>
            Should imported lecture completions earn XP? The default is zero.
          </p>
          <button
            onClick={() => {
              if (confirm('Apply current rewards to historical quests once?'))
                commit((d) => {
                  for (let a of [...d.rows])
                    if (a.historical && active(a))
                      update(d, { ...a, historical: false }, 'Retroactive XP')
                })
            }}
          >
            Award historical XP
          </button>
        </>
      )
    if (modal === 'Import') {
      let keys = Object.keys(csv[0]),
        seen = new Set(all.map((a) => a.world + a.title + (a.date || ''))),
        valid = csv.filter((x) => {
          let t = x[r.title],
            date = x[r.date] || '',
            key = r.world + t + date
          if (
            !t?.trim() ||
            seen.has(key) ||
            (date &&
              (!/^\d{4}-\d\d-\d\d$/.test(date) ||
                isNaN(+parse(date)) ||
                dateKey(parse(date)) !== date))
          )
            return false
          seen.add(key)
          return true
        })
      return (
        <>
          <h2>Import quests</h2>
          {field('world', 'World', '', worlds)}
          {field('title', 'Title column', '', ['', ...keys])}
          {field('date', 'Date column', '', ['', ...keys])}
          <p>
            {valid.length} ready • {csv.length - valid.length} invalid or
            duplicate
          </p>
          {valid.slice(0, 10).map((x, i) => (
            <p key={i}>
              {x[r.title]} {x[r.date]}
            </p>
          ))}
          <button
            disabled={!valid.length || !r.world}
            onClick={() =>
              commit((d) =>
                valid.forEach((x) =>
                  update(
                    d,
                    {
                      id: uid(),
                      title: x[r.title],
                      date: x[r.date] || '',
                      world: r.world,
                      kind: 'Quest',
                      quest: true,
                      status: 'Available',
                      source: 'CSV',
                      created: now(),
                      imported: now(),
                      verification: 'Unverified',
                    },
                    'Imported',
                  ),
                ),
              )
            }
          >
            Confirm import
          </button>
        </>
      )
    }
    if (modal === 'Navigation')
      return (
        <>
          <h2>Menu</h2>
          {nav.map((n) => (
            <button key={n} onClick={() => go(n)}>
              {n}
            </button>
          ))}
        </>
      )
    return (
      <>
        <h2>Upcoming & overdue</h2>
        {list(agenda)}
      </>
    )
  }
  return (
    <div
      className="app"
      dir={p.lang === 'ar' ? 'rtl' : 'ltr'}
      lang={p.lang || 'en'}
    >
      <header>
        <button className="brand" onClick={() => go('World Map')}>
          <svg
            width="39"
            height="43"
            viewBox="0 0 44 48"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          >
            <path d="M22 2 40 17 22 46 4 17Z M22 2 30 18 22 46 14 18Z M4 17 22 23 40 17 M22 2V23" />
          </svg>
          {p.brand}
        </button>
        <button className="date" onClick={() => go('Calendar')}>
          <CalendarDays />
          {pretty(today, {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}
        </button>
        <div className="push line">
          <button title="Search" onClick={search}>
            <Search />
          </button>
          <button
            className="bell"
            title="Notifications"
            onClick={() => M('Alerts')}
          >
            <Bell />
            {agenda.length > 0 && <i />}
          </button>
          <button className="primary" onClick={() => add()}>
            <Plus />
            <span>New quest</span>
          </button>
        </div>
        <button className="player" onClick={() => go('Character')}>
          <img src={avatar} style={{ borderColor: p.frame }} />
          <div>
            <b>{p.name}</b>
            <small>
              Lv. {l} <meter max={cap} value={xp} /> {xp}/{cap} XP
            </small>
          </div>
          <ChevronDown />
        </button>
      </header>
      <nav>
        {nav.map((n, i) => {
          let I = symbols[i]
          return (
            <button
              key={n}
              title={n}
              aria-label={n}
              style={{
                order:
                  split(p.navigation).indexOf(n) < 0
                    ? i
                    : split(p.navigation).indexOf(n),
              }}
              className={
                (page === n || (i === 1 && w) ? 'current ' : '') + 'nav' + i
              }
              onClick={() => go(n)}
            >
              <I />
              <span>
                {p.lang === 'ar'
                  ? [
                      'المركز',
                      'العوالم',
                      'المهام',
                      'التقويم',
                      'الشخصية',
                      'الجوائز',
                      'اليوميات',
                      'التحليلات',
                      'الإعدادات',
                    ][i]
                  : [
                      'Nexus',
                      'Worlds',
                      'Quests',
                      'Calendar',
                      'Character',
                      'Awards',
                      'Chronicle',
                      'Analytics',
                      'Settings',
                    ][i]}
              </span>
            </button>
          )
        })}
        <button className="mobile" onClick={() => M('Navigation')}>
          <Menu />
          <span>More</span>
        </button>
      </nav>
      <main className={map ? 'map' : ''}>
        {map ? (
          <>
            <div className="maphead">
              <div>
                <span className="eyebrow">
                  <Star size={13} /> {campaign.start.slice(0, 4)} Campaign
                </span>
                <h1>World Map</h1>
              </div>
              {switcher()}
            </div>
            <React.Suspense fallback={<p>Loading…</p>}>
              <MapScene
                worlds={worlds}
                rows={rows}
                p={p}
                editing={editing}
                onOpen={(a) =>
                  a.id === 'hub' ? go('Nexus') : editing ? edit(a) : go(a.id)
                }
              />
            </React.Suspense>
            <div className="bottom">
              <button title="Guide" onClick={() => M('Guide')}>
                <HelpCircle />
              </button>
              <button
                title="Toggle sound"
                onClick={() => pref('volume', p.volume ? 0 : 35)}
              >
                {p.volume ? <Volume2 /> : <VolumeX />}
              </button>
              <button
                className={editing ? 'active' : ''}
                onClick={() => E(!editing)}
              >
                <Pencil /> Edit mode
              </button>
              {editing && (
                <button onClick={() => add('World')}>
                  <Plus />
                  World
                </button>
              )}
            </div>
            <button className="questdock" onClick={() => P(!panel)}>
              <ScrollText /> Quest log <b>{open.length}</b>
              <ChevronRight />
            </button>
            {panel && (
              <aside>
                <button className="close" onClick={() => P(false)}>
                  <X />
                </button>
                <h2>Quest log</h2>
                {list([...open].sort(ordered).slice(0, 8))}
                <button onClick={() => go('Quests')}>
                  All quests <ArrowRight />
                </button>
              </aside>
            )}
          </>
        ) : (
          content()
        )}
      </main>
      {!online && (
        <span className="offline">
          {cloud ? 'Offline • cloud writes paused' : 'Offline • local saves'}
        </span>
      )}
      {modal === 'Explore' && w ? (
        <React.Suspense fallback={<p>Loading…</p>}>
          <Explore
            world={w}
            stage={measure(w, rows).stage}
            reduced={p.reduce}
            low={p.low}
            close={() => M('')}
            interact={() => {
              let quest = open.filter((a) => a.world === page).sort(ordered)[0]
              quest ? mission(quest) : add('Quest', page)
            }}
          />
        </React.Suspense>
      ) : (
        modal && <Modal close={() => M('')}>{dialogs()}</Modal>
      )}
      {toast && (
        <div className="toast">
          {toast}
          {undo && (
            <button
              onClick={() => {
                commit(
                  (d) => Object.assign(d, undo, { rev: d.rev }),
                  'Undone',
                  false,
                  false,
                ).then((ok) => {
                  if (ok) {
                    U(null)
                    go('World Map')
                  }
                })
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  )
}
function validate(d) {
  if (
    !Array.isArray(d.rows) ||
    !Array.isArray(d.ledger) ||
    !Array.isArray(d.log) ||
    !d.prefs?.name ||
    !(d.prefs.base > 0) ||
    !(d.prefs.step >= 0) ||
    d.prefs.xp.length !== 6
  )
    throw Error()
  new Intl.DateTimeFormat('en', { timeZone: d.prefs.zone })
  let ids = new Set(d.rows.map((a) => a.id))
  if (
    ids.size !== d.rows.length ||
    !d.rows.some(
      (a) =>
        a.id === d.prefs.campaign && a.kind === 'Campaign' && a.start && a.date,
    )
  )
    throw Error()
  for (let a of [...d.rows, d.prefs])
    if (
      (a.image && !/^data:image\/(png|jpeg|webp);base64,/.test(a.image)) ||
      (a.file &&
        !/^data:(image\/(png|jpeg|webp)|application\/pdf|text\/plain);base64,/.test(
          a.file,
        ))
    )
      throw Error()
  for (let a of d.rows)
    if (
      typeof a.title !== 'string' ||
      !a.title ||
      !a.id ||
      !a.kind ||
      (a.date && isNaN(+parse(a.date))) ||
      [a.parent, a.world, a.campaign, ...(a.deps || [])].some(
        (id) => id && !ids.has(id),
      ) ||
      (a.kind === 'World' && !a.thresholds)
    )
      throw Error()
}

const root = createRoot(document.getElementById('root')!)
async function boot() {
  await connect()
  let hosted = location.pathname === '/app'
  if (hosted && !options.auth) throw Error('Cloud access is unavailable. Your local game is separate.')
  let initial = hosted ? await openCloud() : await read()
  function start(s) {
    if (!hosted) history.replaceState(null, '', '/local')
    root.render(<App initial={s} />)
  }
  if (initial && (hosted || location.pathname === '/local')) start(initial)
  else root.render(<Welcome initial={initial} start={start} />)
}
boot().catch((err) =>
  root.render(
    <main className="welcome">
      <h2>Unable to open the game</h2>
      <p>{err.message}</p>
      <a href="/">Return home</a>{' '}
      {import.meta.env.VITE_STATIC_ONLY !== 'true' && <button onClick={login}>Continue with Google</button>}
    </main>,
  ),
)
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('/sw.js')
