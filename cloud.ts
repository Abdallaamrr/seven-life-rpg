import { uid, now, State } from './engine'
export let cloud = false,
  options: any = {},
  auth: any,
  jwt: any,
  identity = ''
export async function connect() {
  if (!navigator.onLine || import.meta.env.VITE_STATIC_ONLY === 'true') return
  try {
    options = await (await fetch('/api/config', { cache: 'no-store', signal: AbortSignal.timeout(6500) })).json()
  } catch {
    options = {}
  }
}
async function client() {
  if (!options.auth) throw Error('Google access is unavailable')
  if (!auth) {
    let { createInternalNeonAuth } = await import('@neondatabase/auth')
    let neon = createInternalNeonAuth(options.auth)
    auth = neon.adapter
    jwt = neon.getJWTToken
  }
  return auth
}
export async function login() {
  if (!options.auth) await connect()
  if (!options.auth) return alert("Cannot reach SEVEN cloud. Check your connection and try again. Your local game is unchanged.")
  try {
    let result = await (
      await client()
    ).signIn.social({
      provider: 'google',
      callbackURL: location.origin + '/app',
    })
    if (result.error) throw Error()
  } catch {
    alert(
      'Google sign-in unavailable. Check your connection and trusted domain.',
    )
  }
}
export async function logout() {
  await (await client()).signOut()
  location.replace('/')
}
export async function request(
  path = '/api/game',
  method = 'GET',
  payload?: any,
) {
  let api = await client(),
    session = (await api.getSession())?.data
  if (!session?.user?.id || (identity && identity !== session.user.id))
    throw Error('Session expired or account changed. Sign in again.')
  identity = session.user.id
  let token = await jwt()
  if (!token) throw Error('Session expired')
  let res = await fetch(path, {
    method,
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
    },
    body: payload ? JSON.stringify(payload) : undefined,
    cache: 'no-store',
  })
  if (!res.ok)
    throw Error(
      (await res.json().catch(() => null))?.error ||
        'Google session or server unavailable. No cloud changes confirmed.',
    )
  return res.status === 204 ? null : res.json()
}
export async function openCloud() {
  let data = await request()
  cloud = true
  return data
}
export async function sync(prev: State | null, s: State) {
  let old = new Map(
    prev?.rows.map((a, i) => [a.id, { ...a, position: i }]) || [],
  )
  let put = s.rows
    .map((a, position) => ({ ...a, position }))
    .filter(
      (a) =>
        !prev ||
        prev.prefs.semantic !== s.prefs.semantic ||
        JSON.stringify(old.get(a.id)) !== JSON.stringify(a),
    )
  let remove = [...old.keys()].filter((id) => !s.rows.some((a) => a.id === id))
  let adjust = s.ledger.slice(prev?.ledger.length || 0).find((a) => !a.record)
  s.prefs.saved = now()
  let result = await request('/api/game', 'POST', {
    op: uid(),
    rev: s.rev,
    prefs: s.prefs,
    put,
    remove,
    action:
      prev && s.log[0]?.text !== prev.log[0]?.text ? s.log[0]?.text : undefined,
    adjust: adjust
      ? { amount: adjust.amount, reason: adjust.reason }
      : undefined,
  })
  if (result.reload) throw Error('Please reload to see the saved revision.')
  s.rev = result.rev
  s.ledger = [...(prev?.ledger || []), ...result.transactions]
}
