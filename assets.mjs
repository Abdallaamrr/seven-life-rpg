import fs from 'node:fs'
import { createHash } from 'node:crypto'
let urls = fs
  .readdirSync('seven-dist', { recursive: true })
  .filter(
    (p) =>
      /\.(woff2|js|css|webp|png|webmanifest)$/.test(p) && !p.includes('sw.js'),
  )
  .map((p) => '/' + p.replaceAll('\\', '/'))
let probes = []
if (process.env.PRIVATE_BACKUP) {
  const backup = JSON.parse(
    fs.readFileSync(process.env.PRIVATE_BACKUP, 'utf8').replace(/^\uFEFF/, ''),
  )
  probes = [
    backup.prefs.name,
    backup.prefs.profile,
    ...backup.rows
      .filter((r) => ['University', 'Course'].includes(r.kind))
      .map((r) => r.title),
  ].filter((t) => t?.length > 8)
}
let hash = createHash('sha256')
for (let url of urls) {
  let file = fs.readFileSync('seven-dist' + url)
  hash.update(file)
  if (url.endsWith('.js') && probes.some((probe) => file.includes(probe)))
    throw Error('Private seed found')
}
fs.writeFileSync('seven-dist/assets.json', JSON.stringify(urls))
fs.writeFileSync(
  'seven-dist/sw.js',
  fs
    .readFileSync('seven-dist/sw.js', 'utf8')
    .replace(
      'seven-static-2',
      'seven-static-' + hash.digest('hex').slice(0, 12),
    ),
)
