import { describe, expect, it } from 'vitest'
import type { Challenge } from '../types'
import ladder from './ladder.json'
import { categories, ladderCategories } from './categories'
import {
  addCustomChallenges,
  builtInChallenges,
  getAllChallenges,
  getChallenge,
  getChallengesByCategory,
  getLadderChallenges,
  getNextChallenge,
  loadCustomChallenges,
  removeCustomChallenge,
  validateChallenge,
} from './challenges'

const custom = (id: string, overrides: Partial<Challenge> = {}): Challenge => ({
  id,
  title: `Custom ${id}`,
  description: 'd',
  category: 'motions',
  difficulty: 'easy',
  startText: 'a',
  endText: 'b',
  parKeystrokes: 2,
  ...overrides,
})

const byId = (id: string) => {
  const c = getChallenge(id)
  if (!c) throw new Error(`no level ${id}`)
  return c
}

describe('built-in levels', () => {
  it('all pass the same check the Import page uses', () => {
    const failing = builtInChallenges.filter((c): boolean => !validateChallenge(c)).map((c) => c.id)
    expect(failing).toEqual([])
  })

  it('every category on the home page has at least one level', () => {
    const empty = categories.filter((c) => getChallengesByCategory(c.id).length === 0).map((c) => c.id)
    expect(empty).toEqual([])
  })

  it('every level belongs to a category the app shows', () => {
    const known = new Set(categories.map((c) => c.id))
    const orphans = builtInChallenges.filter((c) => !known.has(c.category)).map((c) => c.id)
    expect(orphans).toEqual([])
  })

  it('category ids are unique', () => {
    const ids = categories.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('sorts ids by number, so level 10 comes after level 9', () => {
    const ids = builtInChallenges.map((c) => c.id)
    const sorted = [...ids].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    expect(ids).toEqual(sorted)
  })
})

describe('the skill ladder', () => {
  it('lists the stages in ladder.json order', () => {
    expect(ladderCategories.map((s) => s.id)).toEqual(ladder.map((s) => s.id))
    expect(ladderCategories.every((s) => s.kind === 'ladder')).toBe(true)
  })

  it('runs stage by stage, level by level', () => {
    const levels = getLadderChallenges()
    expect(levels[0].id).toBe('ladder-01-01')
    const stageOrder = levels.map((c) => c.category).filter((cat, i, all) => all[i - 1] !== cat)
    expect(stageOrder).toEqual(ladder.map((s) => s.id))
  })
})

describe('getNextChallenge', () => {
  it('moves to the next level in the same ladder stage', () => {
    expect(getNextChallenge(byId('ladder-01-01'))).toEqual({ challenge: byId('ladder-01-02'), startsNewStage: false })
  })

  it('runs from the last level of a stage into the next stage', () => {
    const stage1 = getChallengesByCategory(ladder[0].id)
    const next = getNextChallenge(stage1[stage1.length - 1])
    expect(next?.challenge.id).toBe('ladder-02-01')
    expect(next?.startsNewStage).toBe(true)
  })

  it('stops at the very last ladder level', () => {
    const levels = getLadderChallenges()
    expect(getNextChallenge(levels[levels.length - 1])).toBeUndefined()
  })

  it('stays inside a course and stops at its end', () => {
    const course = getChallengesByCategory('prose-editing')
    expect(getNextChallenge(course[0])).toEqual({ challenge: course[1], startsNewStage: false })
    expect(getNextChallenge(course[course.length - 1])).toBeUndefined()
  })
})

describe('validateChallenge', () => {
  it('accepts a level with every required field', () => {
    expect(validateChallenge(custom('x'))).toBe(true)
  })

  it.each(['id', 'title', 'description', 'category', 'startText', 'endText', 'parKeystrokes', 'difficulty'])(
    'rejects a level missing %s',
    (field) => {
      const c: Record<string, unknown> = { ...custom('x') }
      delete c[field]
      expect(validateChallenge(c)).toBe(false)
    },
  )

  it('rejects an unknown difficulty and non-objects', () => {
    expect(validateChallenge({ ...custom('x'), difficulty: 'expert' })).toBe(false)
    expect(validateChallenge(null)).toBe(false)
    expect(validateChallenge('level')).toBe(false)
  })
})

describe('imported levels', () => {
  it('are saved, listed alongside built-ins and found by id', () => {
    addCustomChallenges([custom('c1')])
    expect(loadCustomChallenges().map((c) => c.id)).toEqual(['c1'])
    expect(getChallenge('c1')?.title).toBe('Custom c1')
    expect(getAllChallenges()).toHaveLength(builtInChallenges.length + 1)
    expect(getChallengesByCategory('motions').map((c) => c.id)).toContain('c1')
  })

  it('replace an earlier import with the same id instead of duplicating it', () => {
    addCustomChallenges([custom('c1'), custom('c2')])
    addCustomChallenges([custom('c1', { title: 'Updated' })])
    expect(loadCustomChallenges().map((c) => [c.id, c.title])).toEqual([
      ['c1', 'Updated'],
      ['c2', 'Custom c2'],
    ])
  })

  it('can be removed one at a time', () => {
    addCustomChallenges([custom('c1'), custom('c2')])
    removeCustomChallenge('c1')
    expect(loadCustomChallenges().map((c) => c.id)).toEqual(['c2'])
  })

  it('come back empty when storage is corrupted or not a list', () => {
    localStorage.setItem('vim-minigolf:custom-challenges', '{broken')
    expect(loadCustomChallenges()).toEqual([])
    localStorage.setItem('vim-minigolf:custom-challenges', '{"id":"x"}')
    expect(loadCustomChallenges()).toEqual([])
  })
})
