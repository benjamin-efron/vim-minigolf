#!/usr/bin/env node
// Checks every built-in challenge JSON file.
//
//   npm run validate            structure + replay every parSolution in the app's editor engine
//   npm run validate -- --vim   also replay each parSolution in real Vim (if `vim` is installed)
//
// For a challenge with a `parSolution`, the key sequence is replayed in the same
// CodeMirror + codemirror-vim stack the app uses (headless, via jsdom). The level passes
// when the text first matches the target after exactly `parKeystrokes` keypresses -
// the app counts a win the moment the text matches, so a solution never needs a
// trailing <Esc>.
//
// The rules themselves live in level-checks.mjs. Inside GitHub Actions each problem is also
// printed as an annotation, so it shows on the level's line in the PR's "Files changed" tab.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { simulate, tokenize } from './cm-vim-sim.mjs'
import { CHALLENGE_DIR, checkReplay, checkStructure, lineOfId, loadCategoryIds, loadLevelFiles } from './level-checks.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const withVim = process.argv.includes('--vim')
const inGitHub = process.env.GITHUB_ACTIONS === 'true'

const ladder = JSON.parse(readFileSync(join(root, 'src/data/ladder.json'), 'utf8'))
const categoryIds = loadCategoryIds(root, ladder)
const { files, problems: fileProblems } = loadLevelFiles(root)
const fileText = new Map(files.map((f) => [f.name, f.text]))

const errors = [...fileProblems, ...checkStructure(files, ladder, categoryIds)]
const warnings = []

function runVim(startText, keys) {
  const dir = mkdtempSync(join(tmpdir(), 'vmg-'))
  try {
    const file = join(dir, 'buf.txt')
    const script = join(dir, 'keys')
    writeFileSync(file, startText + '\n')
    const raw = tokenize(keys)
      .map((t) => {
        if (t === '<Esc>') return '\x1b'
        if (t === '<CR>') return '\r'
        if (t === '<BS>') return '\x08'
        if (t === '<Tab>') return '\t'
        if (t === '<Space>') return ' '
        const m = /^<C-([a-z])>$/.exec(t)
        if (m) return String.fromCharCode(m[1].charCodeAt(0) - 96)
        return t
      })
      .join('')
    writeFileSync(script, raw + '\x1b\x1b:wq!\r')
    const res = spawnSync(
      'vim',
      [
        '-u', 'NONE', '-i', 'NONE', '-N', '-n', '--not-a-term',
        '--cmd', 'set noswapfile nojoinspaces autoindent expandtab shiftwidth=2 nrformats=bin,hex noesckeys',
        '-s', script, file,
      ],
      { env: { ...process.env, TERM: 'dumb' }, timeout: 10000, stdio: ['ignore', 'ignore', 'ignore'] },
    )
    if (res.error) return { error: res.error.message }
    return { text: readFileSync(file, 'utf8').replace(/\n$/, '') }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const hasVim = withVim && spawnSync('vim', ['--version'], { stdio: 'ignore' }).status === 0
if (withVim && !hasVim) warnings.push({ id: 'vim', file: null, message: '--vim given but vim was not found; skipping the Vim cross-check' })

let replayed = 0
let withoutSolution = 0
for (const { name, levels } of files) {
  for (const c of levels) {
    if (typeof c.parSolution !== 'string' || typeof c.startText !== 'string') {
      withoutSolution++
      continue
    }
    replayed++
    const result = checkReplay(c, simulate, tokenize)
    for (const message of result.errors) errors.push({ id: c.id, file: name, message })
    for (const message of result.warnings) warnings.push({ id: c.id, file: name, message })
    if (hasVim) {
      const v = runVim(c.startText, c.parSolution)
      if (v.error) warnings.push({ id: c.id, file: name, message: `vim: ${v.error}` })
      else if (v.text !== c.endText) warnings.push({ id: c.id, file: name, message: `real Vim ends with ${JSON.stringify(v.text)} instead of the target` })
    }
  }
}

function location(p) {
  if (!p.file) return null
  const path = p.file === 'ladder.json' ? 'src/data/ladder.json' : `${CHALLENGE_DIR}/${p.file}`
  const text = p.file === 'ladder.json' ? readFileSync(join(root, path), 'utf8') : fileText.get(p.file)
  return { path, line: text ? lineOfId(text, p.id) : 1 }
}

// GitHub workflow commands need %, CR and LF escaped.
const esc = (s) => String(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')

function report(kind, p) {
  const loc = location(p)
  const where = loc ? ` (${loc.path}:${loc.line})` : ''
  const line = `${kind === 'error' ? 'error  ' : 'warning'}  ${p.id}${where}: ${p.message}`
  if (kind === 'error') console.error(line)
  else console.warn(line)
  if (inGitHub) {
    const props = loc ? `file=${loc.path},line=${loc.line},title=${esc(p.id)}` : `title=${esc(p.id)}`
    console.log(`::${kind} ${props}::${esc(p.message)}`)
  }
}

for (const w of warnings) report('warning', w)
for (const e of errors) report('error', e)
const total = files.reduce((n, f) => n + f.levels.length, 0)
const summary =
  `${total} levels checked, ${replayed} par solutions replayed` +
  (hasVim ? ' (and cross-checked in Vim)' : '') +
  `, ${withoutSolution} without a par solution. ${errors.length} errors, ${warnings.length} warnings.`
console.log(summary)

if (inGitHub && process.env.GITHUB_STEP_SUMMARY) {
  const rows = [...errors.map((e) => ['❌', e]), ...warnings.map((w) => ['⚠️', w])]
  const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ')
  let md = `## Level check\n\n${errors.length ? '❌' : '✅'} ${summary}\n`
  if (rows.length) {
    md += '\n| | Level | File | Problem |\n|---|---|---|---|\n'
    for (const [icon, p] of rows) {
      const loc = location(p)
      md += `| ${icon} | \`${cell(p.id)}\` | ${loc ? `${loc.path}:${loc.line}` : ''} | ${cell(p.message)} |\n`
    }
  }
  writeFileSync(process.env.GITHUB_STEP_SUMMARY, md, { flag: 'a' })
}

process.exit(errors.length ? 1 : 0)
