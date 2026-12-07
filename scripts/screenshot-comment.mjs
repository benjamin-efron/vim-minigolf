// Builds the markdown for the PR screenshot comment.
//
// Compares the PR's screenshots with the base branch's, file by file. Screens that failed
// come first, with the reason and what the page looked like, then changed and new screens
// (the old version one tap away), then the unchanged ones folded away. One image per row,
// full width, so it reads well in the GitHub mobile app.
//
// Usage: node scripts/screenshot-comment.mjs <headDir> <baseDir> <imageUrlBase> <outFile>
// Optional env: HEAD_SHA, BASE_SHA, BASE_REF, RUN_URL
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const MARKER = '<!-- vim-minigolf-screenshots -->'

const [headDir, baseDir, urlBase, outFile] = process.argv.slice(2)
if (!headDir || !baseDir || !urlBase || !outFile) {
  console.error('usage: screenshot-comment.mjs <headDir> <baseDir> <imageUrlBase> <outFile>')
  process.exit(2)
}

const list = (dir) => (existsSync(dir) ? readdirSync(dir) : [])
const pngs = (dir) => list(dir).filter((f) => f.endsWith('.png') && !f.endsWith('.failed.png'))
const failures = (dir) => list(dir).filter((f) => f.endsWith('.failed.txt')).map((f) => f.replace(/\.failed\.txt$/, ''))
const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
const short = (sha) => (sha ? sha.slice(0, 7) : '')
// "level-solved.png" -> "level solved"
const label = (file) => file.replace(/\.png$/, '').replaceAll('-', ' ')

const failed = failures(headDir).sort()
const headFiles = pngs(headDir).filter((f) => !failed.includes(f.replace(/\.png$/, ''))).sort()
const baseFiles = new Set(pngs(baseDir))
const haveBase = baseFiles.size > 0

const changed = []
const added = []
const unchanged = []
for (const file of headFiles) {
  if (!baseFiles.has(file)) added.push(file)
  else if (hash(path.join(headDir, file)) !== hash(path.join(baseDir, file))) changed.push(file)
  else unchanged.push(file)
}
const removed = [...baseFiles].filter((f) => !headFiles.includes(f) && !failed.includes(f.replace(/\.png$/, ''))).sort()

const img = (dir, file, alt = label(file)) => `<img src="${urlBase}/${dir}/${file}" alt="${alt}" width="100%">`
const { HEAD_SHA, BASE_SHA, BASE_REF = 'base', RUN_URL } = process.env

const lines = [MARKER, '## Screenshots', '']
const total = headFiles.length + failed.length
if (failed.length) {
  lines.push(`**${failed.length} of ${total} screens failed**, so this PR's screenshot check is red. The reason and the page as it was are below.`, '')
}
if (!haveBase) {
  lines.push(`${total} screens from ${short(HEAD_SHA) || 'this PR'}. The base branch couldn't be captured, so there's nothing to compare against.`)
} else if (changed.length + added.length + removed.length === 0) {
  lines.push(`No visible changes: ${failed.length ? `the ${headFiles.length} screens that captured` : `all ${total} screens`} match \`${BASE_REF}\` (${short(BASE_SHA)}).`)
} else {
  const parts = []
  if (changed.length) parts.push(`${changed.length} changed`)
  if (added.length) parts.push(`${added.length} new`)
  if (removed.length) parts.push(`${removed.length} removed`)
  lines.push(`${parts.join(', ')} of ${total} screens, compared with \`${BASE_REF}\` (${short(BASE_SHA)}).`)
}
lines.push('')

for (const name of failed) {
  const reason = readFileSync(path.join(headDir, `${name}.failed.txt`), 'utf8').trim()
  lines.push(`### ${label(name)} (failed)`, '', '```', reason, '```', '')
  if (existsSync(path.join(headDir, `${name}.failed.png`))) lines.push(img('head', `${name}.failed.png`, label(name)), '')
}
if (failed.length && RUN_URL) lines.push(`Full log: [workflow run](${RUN_URL}), step "Screenshot the PR".`, '')

for (const file of changed) {
  lines.push(`### ${label(file)} (changed)`, '', img('head', file), '')
  lines.push('<details><summary>Before</summary>', '', img('base', file), '', '</details>', '')
}
for (const file of haveBase ? added : []) {
  lines.push(`### ${label(file)} (new)`, '', img('head', file), '')
}
if (removed.length) {
  lines.push(`Screens no longer captured: ${removed.map(label).join(', ')}.`, '')
}

if (haveBase && unchanged.length) {
  lines.push(`<details><summary>${unchanged.length} unchanged screens</summary>`, '')
  for (const file of unchanged) lines.push(`**${label(file)}**`, '', img('head', file), '')
  lines.push('</details>', '')
} else if (!haveBase) {
  for (const file of headFiles) lines.push(`### ${label(file)}`, '', img('head', file), '')
}

const footer = [HEAD_SHA && `Commit ${short(HEAD_SHA)}`, RUN_URL && `[workflow run](${RUN_URL})`].filter(Boolean)
if (footer.length) lines.push(`<sub>${footer.join(' · ')}</sub>`)

writeFileSync(outFile, lines.join('\n') + '\n')
console.log(`failed=${failed.length} changed=${changed.length} new=${added.length} removed=${removed.length} unchanged=${unchanged.length}`)
