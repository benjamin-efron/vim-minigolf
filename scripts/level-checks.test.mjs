// @vitest-environment node
// Tests the level checker's rules on small broken examples, so a rule that silently stops
// catching problems fails here instead of letting bad levels through.
import { describe, expect, it } from 'vitest'
import { checkReplay, checkStructure, lineOfId } from './level-checks.mjs'
import { simulate, tokenize } from './cm-vim-sim.mjs'

const ladder = [
  { id: 'ladder-01-hjkl', title: '1. Move', description: 'Move around.' },
  { id: 'ladder-02-insert', title: '2. Insert', description: 'Type things.' },
]
const categoryIds = new Set(['motions', ...ladder.map((s) => s.id)])

const level = (overrides = {}) => ({
  id: 'motions-1',
  title: 'A level',
  description: 'Do a thing.',
  category: 'motions',
  difficulty: 'easy',
  startText: 'abc',
  endText: 'bc',
  parKeystrokes: 1,
  ...overrides,
})

const ladderLevel = (stage, n, overrides = {}) =>
  level({
    id: `ladder-0${stage}-0${n}`,
    category: ladder[stage - 1].id,
    parSolution: 'x',
    hint: 'x deletes a character.',
    techniques: [{ id: 'x', label: 'Delete', pattern: 'x', example: 'x - delete' }],
    ...overrides,
  })

/** A valid set of files: one drill file and both ladder stages. */
const validFiles = () => [
  { name: 'motions.json', levels: [level()] },
  { name: 'ladder-01-hjkl.json', levels: [ladderLevel(1, 1), ladderLevel(1, 2)] },
  { name: 'ladder-02-insert.json', levels: [ladderLevel(2, 1)] },
]

const messages = (files, stages = ladder) => checkStructure(files, stages, categoryIds).map((p) => `${p.id}: ${p.message}`)

describe('checkStructure', () => {
  it('passes a valid set of levels', () => {
    expect(messages(validFiles())).toEqual([])
  })

  it('reports missing fields, bad difficulty and bad par', () => {
    const files = validFiles()
    files[0].levels = [level({ title: undefined, difficulty: 'expert', parKeystrokes: 0 })]
    expect(messages(files)).toEqual([
      'motions-1: "title" must be a string',
      'motions-1: difficulty must be easy, medium or hard',
      'motions-1: parKeystrokes must be a positive whole number',
    ])
  })

  it('reports a level whose start already matches its target', () => {
    const files = validFiles()
    files[0].levels = [level({ endText: 'abc' })]
    expect(messages(files)).toEqual(['motions-1: startText and endText are identical'])
  })

  it('reports duplicate ids across files', () => {
    const files = validFiles()
    files[0].levels.push(level())
    expect(messages(files)).toEqual(['motions-1: duplicate id (also in motions.json)'])
  })

  it('reports unknown categories and levels filed in the wrong file', () => {
    const files = validFiles()
    files[0].levels = [level({ category: 'nope' }), level({ id: 'motions-2', category: 'ladder-01-hjkl' })]
    expect(messages(files)).toEqual([
      'motions-1: unknown category "nope"',
      'motions-2: category "ladder-01-hjkl" doesn\'t match its file; it belongs in ladder-01-hjkl.json',
    ])
  })

  it('reports technique patterns that are broken or always match', () => {
    const files = validFiles()
    files[0].levels = [
      level({
        techniques: [
          { id: 'broken', label: 'l', pattern: '(', example: 'e' },
          { id: 'always', label: 'l', pattern: 'j*', example: 'e' },
          { id: 'incomplete', pattern: 'x' },
        ],
      }),
    ]
    expect(messages(files)).toEqual([
      'motions-1: technique "broken" has an invalid regex /(/',
      'motions-1: technique "always" pattern /j*/ matches even when no keys were pressed',
      'motions-1: a technique is missing "label"',
      'motions-1: a technique is missing "example"',
    ])
  })

  it('requires ladder levels to be numbered in order', () => {
    const files = validFiles()
    files[1].levels = [ladderLevel(1, 1), ladderLevel(1, 3)]
    expect(messages(files)).toEqual(['ladder-01-03: ladder level 2 of stage 1 should have id "ladder-01-02"'])
  })

  it('requires ladder levels to have a par solution, hint and technique', () => {
    const files = validFiles()
    files[2].levels = [ladderLevel(2, 1, { parSolution: undefined, hint: '', techniques: [] })]
    expect(messages(files)).toEqual([
      'ladder-02-01: ladder levels need a parSolution so they can be replayed',
      'ladder-02-01: ladder levels need a hint',
      'ladder-02-01: ladder levels need at least one technique',
    ])
  })

  it('reports a stage in ladder.json with no level file', () => {
    expect(messages(validFiles().slice(0, 2))).toEqual(['ladder-02-insert: no level file ladder-02-insert.json for this stage'])
  })

  it('reports a ladder file that ladder.json does not list', () => {
    expect(messages(validFiles(), ladder.slice(0, 1))).toContain(
      'ladder-02-insert.json: ladder file is not listed in ladder.json, so the game never shows it',
    )
  })

  it('reports badly named or numbered stages in ladder.json', () => {
    const stages = [ladder[0], { ...ladder[1], title: 'Insert' }]
    expect(messages(validFiles(), stages)).toEqual(['ladder-02-insert: stage 2 title should start with "2. "'])
  })
})

describe('checkReplay', () => {
  const replay = (c) => checkReplay(c, simulate, tokenize)

  it('passes a solution that reaches the target in exactly par keys', () => {
    expect(replay(level({ startText: 'one two', endText: 'two', parSolution: 'dw', parKeystrokes: 2 }))).toEqual({ errors: [], warnings: [] })
  })

  it('reports a solution that never reaches the target', () => {
    const { errors } = replay(level({ startText: 'one two', endText: 'one', parSolution: 'x', parKeystrokes: 1 }))
    expect(errors).toEqual(['parSolution never produces endText in the editor. Expected "one", got "ne two"'])
  })

  it('reports a par that does not match the solution length', () => {
    const { errors } = replay(level({ startText: 'one two', endText: 'two', parSolution: 'dw', parKeystrokes: 3 }))
    expect(errors).toEqual(['parSolution reaches the target in 2 keystrokes but parKeystrokes is 3'])
  })

  it('reports keys left over after the target is reached', () => {
    const { errors } = replay(level({ startText: 'abc', endText: 'bc', parSolution: 'xl', parKeystrokes: 1 }))
    expect(errors).toEqual(['parSolution has 1 extra key(s) after the target is reached (the game ends the level the moment the text matches)'])
  })

  it('warns when the par solution skips the level\'s own technique', () => {
    const { errors, warnings } = replay(
      level({ startText: 'abc', endText: 'bc', parSolution: 'x', techniques: [{ id: 'dw', label: 'l', pattern: 'dw', example: 'e' }] }),
    )
    expect(errors).toEqual([])
    expect(warnings).toEqual(['par solution doesn\'t use its own technique "dw"'])
  })
})

describe('lineOfId', () => {
  it('finds the line a level starts on, for CI annotations', () => {
    const text = '[\n  {\n    "id": "a"\n  },\n  {\n    "id": "b"\n  }\n]'
    expect(lineOfId(text, 'a')).toBe(3)
    expect(lineOfId(text, 'b')).toBe(6)
    expect(lineOfId(text, 'missing')).toBe(1)
  })
})
