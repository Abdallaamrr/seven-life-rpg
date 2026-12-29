import { cloud, options, login, sync, logout } from './cloud'
import React, { useState } from 'react'
import { uid, now, domain, pipelines, stages, initialize } from './engine'
import {
  Sparkles,
  ArrowRight,
  Globe,
  ShieldCheck,
  ChevronLeft,
} from 'lucide-react'
const templates = [
  'Academy',
  'Gateway',
  'Laboratory',
  'Enterprise',
  'Forge',
  'Studio',
  'Workshop',
]
const hues = [
  '#a8bfff',
  '#87dfff',
  '#81edc5',
  '#f6cc80',
  '#ff9487',
  '#ffafd6',
  '#f5b17e',
]
export function createUniverse(name, choices, title, start, end, zone, lang) {
  let campaign = uid(),
    stamp = now(),
    rows: any[] = [
      {
        id: campaign,
        title,
        kind: 'Campaign',
        start,
        date: end,
        created: stamp,
        modified: stamp,
      },
    ]
  choices.forEach((i, j) =>
    rows.push({
      id: uid(),
      kind: 'World',
      campaign,
      title: templates[i],
      model: i,
      color: hues[i],
      categories: domain[i],
      pipeline: pipelines[i],
      thresholds: '0,1,25,50,80,100',
      stageNames: stages.join('|'),
      method: 'All quests',
      created: stamp,
      modified: stamp,
      x:
        choices.length === 7
          ? [21, 46, 74, 87, 67, 32, 11][j]
          : 50 + 38 * Math.sin((j * 2 * Math.PI) / choices.length),
      y:
        choices.length === 7
          ? [24, 14, 22, 54, 80, 81, 56][j]
          : 50 - 32 * Math.cos((j * 2 * Math.PI) / choices.length),
    }),
  )
  return {
    rows,
    ledger: [],
    log: [],
    rev: 0,
    prefs: {
      name,
      lang,
      brand: 'SEVEN',
      campaign,
      zone,
      xp: [10, 25, 50, 100, 250, 500],
      base: 100,
      step: 50,
      theme: 'Plum',
      view: '3D',
      minutes: 25,
      volume: 0,
    },
  }
}
export default function Welcome({ start, initial }) {
  const [setup, set] = useState(false),
    [ar, A] = useState(false),
    [chosen, C] = useState([0, 1, 2, 3, 4, 5, 6]),
    [index, I] = useState(4),
    [angle, turn] = useState(0)
  let t = (en, arabic) => (ar ? arabic : en),
    year = new Date().getFullYear(),
    today = new Date().toISOString().slice(0, 10)
  return (
    <main className="welcome" dir={ar ? 'rtl' : 'ltr'}>
      <div className="welcomeNav">
        <b>♢　SEVEN</b>
        <a href="#guide">{t('How it works', 'طريقة اللعب')}</a>
        <a href="/privacy">{t('Privacy', 'الخصوصية')}</a>
        <button onClick={() => A(!ar)}>
          <Globe size={16} />
          {ar ? 'English' : 'العربية'}
        </button>
      </div>
      <div className="hero">
        {cloud && !setup ? (
          <section>
            <span className="eyebrow">Google verified</span>
            <h2>Choose your starting point</h2>
            <p>
              No cloud game was found for this account. If you already have a game, check which Google account you used. Your local game stays separate.</p>
            <button onClick={() => set(true)}>Start a new game</button>{' '}
            <button onClick={logout}>Sign out</button>
          </section>
        ) : !setup ? (
          <section>
            <span className="eyebrow">
              <Sparkles size={16} /> {t('The Year I Become', 'عام التحوّل')}
            </span>
            <h1>
              {t('Your life is', 'حياتك هي')}
              <br />
              <em>{t('the adventure.', 'المغامرة.')}</em>
            </h1>
            <p>
              {t(
                'Turn your goals into worlds, your tasks into quests and your achievements into a universe that grows with you.',
                'حوّل أهدافك إلى عوالم ومهامك إلى مغامرات وإنجازاتك إلى كون ينمو معك.',
              )}
            </p>
            <div className="line">
              <button
                className="primary"
                onClick={() => (initial ? start(initial) : set(true))}
              >
                {initial
                  ? t('Continue on this device', 'متابعة على هذا الجهاز')
                  : t('Start Your Adventure', 'ابدأ مغامرتك')}
                <ArrowRight />
              </button>
              <button
                onClick={() =>
                  document
                    .getElementById('guide')
                    ?.scrollIntoView({ behavior: 'smooth' })
                }
              >
                {t('Explore the Game', 'اكتشف اللعبة')}
              </button>
            </div>
            {options.auth ? (
              <p>
                <button onClick={login}>{t('Continue with Google', 'المتابعة باستخدام Google')}</button>　
                <small>{t('Save to Neon across devices', 'احفظ تقدمك عبر الأجهزة مع Neon')}</small>
              </p>
            ) : (
              <p>
                <small>
                  {t(
                    'Saved on this device · No account required',
                    'محفوظ على هذا الجهاز · لا حاجة إلى حساب',
                  )}
                </small>
                {options.pending && <><br/><small>{t('Google sign-in and cloud saves are awaiting setup.', 'تسجيل الدخول بحساب Google والحفظ السحابي قيد الإعداد.')}</small></>}
              </p>
            )}
          </section>
        ) : (
          <form
            className="card"
            onSubmit={async (e) => {
              e.preventDefault()
              let f = new FormData(e.currentTarget),
                name = String(f.get('player')).trim(),
                title = String(f.get('title')).trim(),
                from = String(f.get('start')),
                end = String(f.get('end'))
              if (!name || !title || end < from || !chosen.length)
                return alert(
                  'Choose a name, valid dates and at least one template.',
                )
              let s = createUniverse(
                name,
                chosen,
                title,
                from,
                end,
                Intl.DateTimeFormat().resolvedOptions().timeZone,
                ar ? 'ar' : 'en',
              )
              try {
                if (cloud) await sync(null, s)
                else await initialize(s)
                start(s)
              } catch {
                alert(
                  cloud ? 'Cloud save failed. Check your connection and try again.' : 'Unable to create a local save. Reload and check browser storage.',
                )
              }
            }}
          >
            <button
              type="button"
              onClick={() => (cloud ? location.assign('/') : set(false))}
            >
              <ChevronLeft />
              {t('Back', 'عودة')}
            </button>
            <h3>{t('Create your universe', 'أنشئ عالمك')}</h3>
            <div className="fields">
              <label>
                {t('Character name', 'اسم الشخصية')}
                <input name="player" required maxLength={60} />
              </label>
              <label>
                {t('Campaign', 'الحملة')}
                <input
                  name="title"
                  defaultValue={t('The Year I Become', 'عام التحوّل')}
                  required
                />
              </label>
              <label>
                {t('Start', 'البداية')}
                <input name="start" type="date" defaultValue={today} required />
              </label>
              <label>
                {t('End', 'النهاية')}
                <input
                  name="end"
                  type="date"
                  defaultValue={year + 1 + '-12-31'}
                  required
                />
              </label>
            </div>
            <p>
              {t(
                'Select starter worlds. Change them anytime.',
                'اختر عوالم البداية. يمكنك تغييرها لاحقًا.',
              )}
            </p>
            <div className="tools">
              {templates.map((v, i) => (
                <button
                  type="button"
                  key={i}
                  aria-pressed={chosen.includes(i)}
                  className={chosen.includes(i) ? 'active' : ''}
                  onClick={() =>
                    C(
                      chosen.includes(i)
                        ? chosen.filter((a) => a !== i)
                        : [...chosen, i],
                    )
                  }
                >
                  {chosen.includes(i) ? '✓ ' : ''}
                  {v}
                </button>
              ))}
            </div>
            <button className="primary">
              {cloud
                ? 'Create cloud game'
                : t('Create local game', 'إنشاء لعبة محلية')}
            </button>
          </form>
        )}
        <div className="orrery" style={{ perspective: 950 }}>
          <div
            style={{ transform: 'rotateX(58deg) rotateZ(' + angle + 'deg)' }}
          >
            {[0, 1, 2, 3, 5, 6, 7].map((n, i) => (
              <button
                key={n}
                title={templates[i]}
                style={{
                  transform:
                    'rotateZ(' +
                    (i * 360) / 7 +
                    'deg) translateY(-190%) rotateZ(' +
                    (-angle - (i * 360) / 7) +
                    'deg) rotateX(-58deg)',
                }}
                onClick={() => {
                  I(n)
                  turn((-i * 360) / 7)
                }}
              >
                <img alt={templates[i]} src={'/' + n + '.webp'} />
              </button>
            ))}
          </div>
          <img alt="Preview" src={'/' + index + '.webp'} />
          <small>
            {t('Interactive preview', 'معاينة تفاعلية')}　✧　
            {index === 4 ? 'Nexus' : templates[index > 4 ? index - 1 : index]}
          </small>
        </div>
      </div>
      <div id="guide" className="steps">
        {[
          t('Choose a world', 'اختر عالمك'),
          t('Complete a quest', 'أكمل مهمة'),
          t('Grow your character', 'طوّر شخصيتك'),
        ].map((v, i) => (
          <section key={v}>
            <span className="eyebrow">0{i + 1}　✦</span>
            <h3>{v}</h3>
            <p>
              {
                [
                  t(
                    'Start from a template or build your own island.',
                    'ابدأ بقالب أو ابنِ جزيرتك الخاصة.',
                  ),
                  t(
                    'Confirm a real action. Exploring alone gives no XP.',
                    'أكّد نشاطًا حقيقيًا. الاستكشاف وحده لا يمنحك نقاطًا.',
                  ),
                  t(
                    'Earn XP, equip rewards and see new structures appear.',
                    'اكسب النقاط وافتح المكافآت وشاهد مباني جديدة.',
                  ),
                ][i]
              }
            </p>
          </section>
        ))}
      </div>
      <section id="privacy">
        <h3>
          <ShieldCheck />{' '}
          {t('Where is my progress saved?', 'أين تُحفظ بياناتي؟')}
        </h3>
        <p>
          {t(
            'Google sign-in opens a separate cloud game saved to Neon. This site saves one local game per browser profile. Anyone using that profile can open it. Use a private profile and export a JSON backup in Settings before switching devices.',
            'عند توفر تسجيل الدخول بحساب Google تُحفظ لعبة منفصلة على Neon. تُحفظ اللعبة المحلية في المتصفح ويمكن لكل من يستخدم ملف المتصفح فتحها. صدّر نسخة احتياطية من الإعدادات.',
          )}
        </p>
      </section>
    </main>
  )
}
