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
import { readdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { simulate, tokenize } from './cm-vim-sim.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const challengeDir = join(root, 'src/data/challenges')
const withVim = process.argv.includes('--vim')

const errors = []
const warnings = []
const err = (id, msg) => errors.push(`${id}: ${msg}`)
const warn = (id, msg) => warnings.push(`${id}: ${msg}`)

// Category ids: the original categories in categories.ts, plus the ladder stages.
const categoriesSrc = readFileSync(join(root, 'src/data/categories.ts'), 'utf8')
const categoryIds = new Set([...categoriesSrc.matchAll(/id:\s*'([^']+)'/g)].map((m) => m[1]))
const ladder = JSON.parse(readFileSync(join(root, 'src/data/ladder.json'), 'utf8'))
for (const stage of ladder) categoryIds.add(stage.id)

const challenges = []
for (const file of readdirSync(challengeDir).filter((f) => f.endsWith('.json')).sort()) {
  let data
  try {
    data = JSON.parse(readFileSync(join(challengeDir, file), 'utf8'))
  } catch (e) {
    err(file, `invalid JSON (${e.message})`)
    continue
  }
  if (!Array.isArray(data)) {
    err(file, 'top level must be an array')
    continue
  }
  for (const c of data) challenges.push({ ...c, _file: file })
}

const seen = new Set()
for (const c of challenges) {
  const id = c.id ?? `(missing id in ${c._file})`
  for (const field of ['id', 'title', 'description', 'category', 'startText', 'endText']) {
    if (typeof c[field] !== 'string') err(id, `"${field}" must be a string`)
  }
  if (!['easy', 'medium', 'hard'].includes(c.difficulty)) err(id, 'difficulty must be easy, medium or hard')
  if (!Number.isInteger(c.parKeystrokes) || c.parKeystrokes < 1) err(id, 'parKeystrokes must be a positive integer')
  if (seen.has(c.id)) err(id, 'duplicate id')
  seen.add(c.id)
  if (!categoryIds.has(c.category)) err(id, `unknown category "${c.category}"`)
  if (c.startText === c.endText) err(id, 'startText and endText are identical')
  for (const t of c.techniques ?? []) {
    try {
      new RegExp(t.pattern)
    } catch {
      err(id, `technique "${t.id}" has an invalid regex`)
    }
  }
}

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
if (withVim && !hasVim) warnings.push('--vim given but vim was not found; skipping the Vim cross-check')

let replayed = 0
let withoutSolution = 0
for (const c of challenges) {
  if (typeof c.parSolution !== 'string') {
    withoutSolution++
    continue
  }
  replayed++
  const tokens = tokenize(c.parSolution)
  const { states, errors: simErrors } = simulate(c.startText, c.parSolution)
  for (const e of simErrors) err(c.id, `replay: ${e}`)
  const firstMatch = states.indexOf(c.endText)
  if (firstMatch === -1) {
    err(c.id, `parSolution does not produce endText in the editor (got ${JSON.stringify(states.at(-1))})`)
  } else if (firstMatch + 1 !== c.parKeystrokes) {
    err(c.id, `parSolution reaches the target in ${firstMatch + 1} keystrokes but par is ${c.parKeystrokes}`)
  } else if (firstMatch + 1 !== tokens.length) {
    err(c.id, `parSolution has ${tokens.length - firstMatch - 1} extra keys after the target is reached`)
  }
  const joined = tokens.join('')
  for (const t of c.techniques ?? []) {
    try {
      if (!new RegExp(t.pattern).test(joined)) warn(c.id, `par solution doesn't use its own technique "${t.id}"`)
    } catch {
      /* reported above */
    }
  }
  if (hasVim) {
    const v = runVim(c.startText, c.parSolution)
    if (v.error) warn(c.id, `vim: ${v.error}`)
    else if (v.text !== c.endText) warn(c.id, `real Vim ends with ${JSON.stringify(v.text)} instead of the target`)
  }
}

for (const w of warnings) console.warn(`warning  ${w}`)
for (const e of errors) console.error(`error    ${e}`)
console.log(
  `${challenges.length} challenges checked, ${replayed} par solutions replayed` +
    (hasVim ? ' (and cross-checked in Vim)' : '') +
    `, ${withoutSolution} without a par solution. ${errors.length} errors, ${warnings.length} warnings.`,
)
process.exit(errors.length ? 1 : 0)
