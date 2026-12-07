// Builds the markdown for the PR screenshot comment.
//
// Compares the PR's screenshots with the base branch's, file by file, and lists changed
// and new screens first (with the old version one tap away), then the unchanged ones
// folded away. Laid out for a phone: one image per row, full width.
//
// Usage: node scripts/screenshot-comment.mjs <headDir> <baseDir> <imageUrlBase> <outFile>
// Optional env: HEAD_SHA, BASE_SHA, BASE_REF, RUN_URL, CAPTURE_OUTCOME
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const MARKER = '<!-- vim-minigolf-screenshots -->'

const [headDir, baseDir, urlBase, outFile] = process.argv.slice(2)
if (!headDir || !baseDir || !urlBase || !outFile) {
  console.error('usage: screenshot-comment.mjs <headDir> <baseDir> <imageUrlBase> <outFile>')
  process.exit(2)
}

const pngs = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.png')) : [])
const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
const short = (sha) => (sha ? sha.slice(0, 7) : '')
// "desktop-level-solved.png" -> "Desktop: level solved"
const label = (file) => {
  const [project, ...rest] = file.replace(/\.png$/, '').split('-')
  return `${project[0].toUpperCase()}${project.slice(1)}: ${rest.join(' ')}`
}
const projectOrder = (file) => (file.startsWith('desktop-') ? 0 : 1)
const byProjectThenName = (a, b) => projectOrder(a) - projectOrder(b) || a.localeCompare(b)

const headFiles = pngs(headDir).sort(byProjectThenName)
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
const removed = [...baseFiles].filter((f) => !headFiles.includes(f)).sort(byProjectThenName)

const img = (dir, file) => `<img src="${urlBase}/${dir}/${file}" alt="${label(file)}" width="100%">`
const { HEAD_SHA, BASE_SHA, BASE_REF = 'base', RUN_URL, CAPTURE_OUTCOME } = process.env

const lines = [MARKER, '## Screenshots', '']
const total = headFiles.length
if (!haveBase) {
  lines.push(`${total} screens from ${short(HEAD_SHA) || 'this PR'}. The base branch couldn't be captured, so there's nothing to compare against.`)
} else if (changed.length + added.length + removed.length === 0) {
  lines.push(`No visible changes: all ${total} screens match \`${BASE_REF}\` (${short(BASE_SHA)}).`)
} else {
  const parts = []
  if (changed.length) parts.push(`${changed.length} changed`)
  if (added.length) parts.push(`${added.length} new`)
  if (removed.length) parts.push(`${removed.length} removed`)
  lines.push(`${parts.join(', ')} of ${total} screens, compared with \`${BASE_REF}\` (${short(BASE_SHA)}).`)
}
if (CAPTURE_OUTCOME && CAPTURE_OUTCOME !== 'success') {
  lines.push('', `**Some screens failed to capture or logged errors.** Details are in the [workflow run](${RUN_URL}).`)
}
lines.push('')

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
console.log(`changed=${changed.length} new=${added.length} removed=${removed.length} unchanged=${unchanged.length}`)
