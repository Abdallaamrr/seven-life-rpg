import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { interval, conflicts, nextDate } from './schedule.mjs'
import sharp from 'sharp'
const a = { time: '10:00', date: '2027-01-01', end: '11:00' }
for (let [time, end, n] of [
  ['09:45', '10:15', 1],
  ['10:01', '10:05', 1],
  ['11:00', '11:05', 0],
  ['10:00', '11:00', 1],
])
  assert.equal(conflicts([a, { ...a, time, end }], 'UTC').length, n)
assert.equal(
  conflicts(
    [a, { ...a, date: '2026-12-31', time: '23:55', end: '10:05' }],
    'UTC',
  ).length,
  1,
)
assert.equal(
  conflicts(
    [a, { ...a, time: '12:00', end: '13:00', zone: 'Africa/Cairo' }],
    'UTC',
  ).length,
  1,
)
assert.throws(() =>
  interval({ ...a, date: '2027-03-14', time: '02:30' }, 'America/New_York'),
)
assert.equal(
  nextDate({ ...a, date: '2028-01-31', repeat: 'month' }),
  '2028-02-29',
)
mkdirSync('previews', { recursive: true })
const url = process.env.TEST_URL || 'http://localhost:4174'
if (!process.env.TEST_URL) {
  assert.equal((await fetch(url + '/api/game')).status, 401)
  assert.equal(
    (
      await fetch(url + '/api/game', {
        method: 'POST',
        headers: { origin: 'https://example.com' },
      })
    ).status,
    403,
  )
  assert.equal((await fetch(url + '/api/health')).status, 200)
  console.log('API checks passed')
}
console.log('Calendar checks passed')
const b = await chromium.launch({
  channel: 'msedge',
  args: ['--enable-unsafe-swiftshader'],
})
let ctx = await b.newContext({ viewport: { width: 1366, height: 800 } }),
  p = await ctx.newPage()
let errors = []
p.on('requestfailed', (req) =>
  console.log(new URL(req.url()).pathname, req.failure()?.errorText),
)
p.on('pageerror', (e) => {
  console.log(e.message.slice(0, 120))
  errors.push(e)
})
p.setDefaultTimeout(9000)
let click = (name) =>
    p.getByRole('button', { name, exact: true }).first().click(),
  screen = async (name) => {
    await p.waitForTimeout(800)
    await sharp(await p.screenshot())
      .resize(860)
      .toFile('previews/' + name + '.webp')
  }
try {
  await p.goto(url)
  await p.getByText('Start Your Adventure').waitFor()
  await screen('seven')
  await click('Start Your Adventure')
  await p.getByLabel('Character name').fill('Test traveller')
  await click('Create local game')
  await p.locator('.island img').first().waitFor()
  await p.waitForFunction(() =>
    Array.from(document.querySelectorAll('.island img')).every(
      (img) => img.naturalWidth > 0,
    ),
  )
  assert.equal(
    await p
      .locator('.float')
      .first()
      .evaluate((el) => getComputedStyle(el).opacity),
    '1',
  )
  await screen('islands')
  await p.setViewportSize({ width: 390, height: 844 })
  await screen('mobile-islands')
  await p.setViewportSize({ width: 1366, height: 800 })
  await click('3D')
  await p.locator('.modeled').waitFor()
  await screen('world')
  assert.equal(await p.locator('.island').count(), 8)
  await p.locator('.island').filter({ hasText: 'Academy' }).click()
  await click('Enter building')
  await p.locator('.room canvas').waitFor()
  await click('Skip intro')
  await p.keyboard.down('w')
  await p.waitForTimeout(2200)
  await p.keyboard.up('w')
  await p.getByText('Open mission').waitFor()
  await screen('interior')
  await click('Open mission')
  await p
    .locator('dialog')
    .getByLabel('Title', { exact: true })
    .fill('Test walk')
  await click('Save quest')
  await p.locator('.circle').first().click()
  await p.waitForTimeout(500)
  await p.reload()
  await p.getByText('25/100 XP', { exact: false }).first().waitFor()
  await click('2D')
  await p.waitForTimeout(400)
  await click('Dashboard')
  await p.getByText('Next action', { exact: true }).first().waitFor()
  await p.evaluate(() => navigator.serviceWorker.ready)
  await ctx.setOffline(true)
  await p.reload()
  await p.getByText('Next action', { exact: true }).first().waitFor()
  await ctx.setOffline(false)
  await p.setViewportSize({ width: 390, height: 844 })
  assert.ok(await p.evaluate(() => document.body.scrollWidth <= 390))
  assert.equal(errors.length, 0)
  console.log(
    'New game, 3D island, interior, movement, interaction, quest, XP, reload, views, offline, mobile passed',
  )
} catch (e) {
  console.log(
    e.message.slice(0, 380),
    (await p.locator('body').innerText()).slice(0, 280),
  )
  await screen('issue')
  process.exitCode = 1
} finally {
  await b.close()
}
