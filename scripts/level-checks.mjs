// The rules every level file has to follow. `validate-challenges.mjs` runs these against the
// real files; `level-checks.test.mjs` runs them against small broken examples so the rules
// themselves are tested. Each problem is { id, file, message } so a report can point at the
// exact level and file.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export const CHALLENGE_DIR = 'src/data/challenges'

/** Reads every level file. Unreadable files come back as problems instead of throwing. */
export function loadLevelFiles(root) {
  const dir = join(root, CHALLENGE_DIR)
  const files = []
  const problems = []
  for (const name of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
    const text = readFileSync(join(dir, name), 'utf8')
    let data
    try {
      data = JSON.parse(text)
    } catch (e) {
      problems.push({ id: name, file: name, message: `invalid JSON (${e.message})` })
      continue
    }
    if (!Array.isArray(data)) {
      problems.push({ id: name, file: name, message: 'top level must be an array of levels' })
      continue
    }
    files.push({ name, text, levels: data })
  }
  return { files, problems }
}

/** Category ids declared in categories.ts (courses and drills), plus every ladder stage. */
export function loadCategoryIds(root, ladder) {
  const src = readFileSync(join(root, 'src/data/categories.ts'), 'utf8')
  const ids = new Set([...src.matchAll(/id:\s*'([^']+)'/g)].map((m) => m[1]))
  for (const stage of ladder) ids.add(stage.id)
  return ids
}

/** 1-based line of a level's `"id": "..."` in its file, so CI can annotate the right line. */
export function lineOfId(text, id) {
  const idx = text.indexOf(`"id": ${JSON.stringify(id)}`)
  return idx === -1 ? 1 : text.slice(0, idx).split('\n').length
}

const pad2 = (n) => String(n).padStart(2, '0')

/**
 * Structure and convention checks that need no editor.
 *
 * @param {{ name: string, levels: any[] }[]} files  level files (name like "ladder-04-words.json")
 * @param {{ id: string, title: string, description: string }[]} ladder  contents of ladder.json
 * @param {Set<string>} categoryIds  every valid category id
 */
export function checkStructure(files, ladder, categoryIds) {
  const problems = []
  const add = (id, file, message) => problems.push({ id, file, message })
  const seen = new Map()
  const ladderIds = new Set(ladder.map((s) => s.id))

  for (const { name, levels } of files) {
    const fileCategory = name.replace(/\.json$/, '')
    if (levels.length === 0) add(name, name, 'file has no levels')

    levels.forEach((c, index) => {
      const id = typeof c?.id === 'string' ? c.id : `(level ${index + 1} has no id)`
      for (const field of ['id', 'title', 'description', 'category', 'startText', 'endText']) {
        if (typeof c[field] !== 'string') add(id, name, `"${field}" must be a string`)
        else if (field !== 'startText' && field !== 'endText' && c[field].trim() === '') add(id, name, `"${field}" is empty`)
      }
      if (!['easy', 'medium', 'hard'].includes(c.difficulty)) add(id, name, 'difficulty must be easy, medium or hard')
      if (!Number.isInteger(c.parKeystrokes) || c.parKeystrokes < 1) add(id, name, 'parKeystrokes must be a positive whole number')
      if (c.hint !== undefined && typeof c.hint !== 'string') add(id, name, '"hint" must be a string')
      if (c.parSolution !== undefined && typeof c.parSolution !== 'string') add(id, name, '"parSolution" must be a string')
      if (typeof c.id === 'string') {
        if (seen.has(c.id)) add(id, name, `duplicate id (also in ${seen.get(c.id)})`)
        else seen.set(c.id, name)
      }
      if (typeof c.category === 'string') {
        if (!categoryIds.has(c.category)) add(id, name, `unknown category "${c.category}"`)
        else if (c.category !== fileCategory) add(id, name, `category "${c.category}" doesn't match its file; it belongs in ${c.category}.json`)
      }
      if (typeof c.startText === 'string' && c.startText === c.endText) add(id, name, 'startText and endText are identical')

      if (c.techniques !== undefined && !Array.isArray(c.techniques)) add(id, name, '"techniques" must be an array')
      for (const t of Array.isArray(c.techniques) ? c.techniques : []) {
        for (const field of ['id', 'label', 'pattern', 'example']) {
          if (typeof t?.[field] !== 'string') add(id, name, `a technique is missing "${field}"`)
        }
        if (typeof t?.pattern === 'string') {
          try {
            const re = new RegExp(t.pattern)
            // A pattern that matches no keys at all would mark the technique as used every time.
            if (re.test('')) add(id, name, `technique "${t.id}" pattern /${t.pattern}/ matches even when no keys were pressed`)
          } catch {
            add(id, name, `technique "${t.id}" has an invalid regex /${t.pattern}/`)
          }
        }
      }
    })

    // Skill ladder conventions (see README "Adding levels").
    if (ladderIds.has(fileCategory)) {
      const stageNumber = ladder.findIndex((s) => s.id === fileCategory) + 1
      levels.forEach((c, index) => {
        const id = typeof c?.id === 'string' ? c.id : `(level ${index + 1} has no id)`
        const expected = `ladder-${pad2(stageNumber)}-${pad2(index + 1)}`
        if (c.id !== expected) add(id, name, `ladder level ${index + 1} of stage ${stageNumber} should have id "${expected}"`)
        if (typeof c.parSolution !== 'string') add(id, name, 'ladder levels need a parSolution so they can be replayed')
        if (typeof c.hint !== 'string' || c.hint.trim() === '') add(id, name, 'ladder levels need a hint')
        if (!Array.isArray(c.techniques) || c.techniques.length === 0) add(id, name, 'ladder levels need at least one technique')
      })
    }
  }

  // ladder.json itself: numbered titles in order, one file per stage, no stray ladder files.
  const fileNames = new Set(files.map((f) => f.name))
  const stageIds = new Set()
  ladder.forEach((stage, index) => {
    const n = index + 1
    if (stageIds.has(stage.id)) add(stage.id, 'ladder.json', 'duplicate stage id')
    stageIds.add(stage.id)
    if (!new RegExp(`^ladder-${pad2(n)}-[a-z0-9-]+$`).test(stage.id)) add(stage.id, 'ladder.json', `stage ${n} id should look like "ladder-${pad2(n)}-<slug>"`)
    if (!String(stage.title ?? '').startsWith(`${n}. `)) add(stage.id, 'ladder.json', `stage ${n} title should start with "${n}. "`)
    if (typeof stage.description !== 'string' || stage.description.trim() === '') add(stage.id, 'ladder.json', 'stage needs a description')
    if (!fileNames.has(`${stage.id}.json`)) add(stage.id, 'ladder.json', `no level file ${stage.id}.json for this stage`)
  })
  for (const { name } of files) {
    const cat = name.replace(/\.json$/, '')
    if (cat.startsWith('ladder-') && !ladderIds.has(cat)) add(name, name, 'ladder file is not listed in ladder.json, so the game never shows it')
  }

  return problems
}

/**
 * Replays one level's parSolution with `simulate` (see cm-vim-sim.mjs) and checks that the text
 * first matches endText after exactly parKeystrokes keys, with nothing left over.
 * Returns { errors, warnings }, each a list of messages.
 */
export function checkReplay(c, simulate, tokenize) {
  const errors = []
  const warnings = []
  const tokens = tokenize(c.parSolution)
  const { states, errors: simErrors } = simulate(c.startText, c.parSolution)
  for (const e of simErrors) errors.push(`replay: ${e}`)
  const firstMatch = states.indexOf(c.endText)
  if (firstMatch === -1) {
    errors.push(`parSolution never produces endText in the editor. Expected ${JSON.stringify(c.endText)}, got ${JSON.stringify(states.at(-1) ?? c.startText)}`)
  } else if (firstMatch + 1 !== c.parKeystrokes) {
    errors.push(`parSolution reaches the target in ${firstMatch + 1} keystrokes but parKeystrokes is ${c.parKeystrokes}`)
  } else if (firstMatch + 1 !== tokens.length) {
    errors.push(`parSolution has ${tokens.length - firstMatch - 1} extra key(s) after the target is reached (the game ends the level the moment the text matches)`)
  }
  const joined = tokens.join('')
  for (const t of c.techniques ?? []) {
    try {
      if (!new RegExp(t.pattern).test(joined)) warnings.push(`par solution doesn't use its own technique "${t.id}"`)
    } catch {
      /* reported by checkStructure */
    }
  }
  return { errors, warnings }
}
