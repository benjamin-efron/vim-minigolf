import { describe, expect, it } from 'vitest'
import type { Challenge } from '../types'
import { evaluateTechniques, findInefficiencies } from './analysis'

const challenge = (techniques: Challenge['techniques']): Challenge => ({
  id: 't',
  title: 't',
  description: 't',
  category: 'motions',
  difficulty: 'easy',
  startText: 'a',
  endText: 'b',
  parKeystrokes: 1,
  techniques,
})

const keys = (s: string) => [...s]
const ids = (log: string[]) => findInefficiencies(log).map((i) => i.id)

describe('evaluateTechniques', () => {
  it('returns nothing when the level lists no techniques', () => {
    expect(evaluateTechniques(challenge(undefined), keys('x'))).toEqual([])
    expect(evaluateTechniques(challenge([]), keys('x'))).toEqual([])
  })

  it('marks a technique used when its pattern matches the joined keys', () => {
    const result = evaluateTechniques(
      challenge([
        { id: 'ciw', label: 'Change word', pattern: 'ciw', example: '' },
        { id: 'dot', label: 'Repeat', pattern: '\\.', example: '' },
      ]),
      ['c', 'i', 'w', 'f', 'o', 'o', '<Esc>'],
    )
    expect(result.map((t) => [t.id, t.used])).toEqual([
      ['ciw', true],
      ['dot', false],
    ])
  })

  it('matches across named keys like <Esc>', () => {
    const [t] = evaluateTechniques(challenge([{ id: 'x', label: '', pattern: 'a<Esc>', example: '' }]), ['a', '<Esc>'])
    expect(t.used).toBe(true)
  })

  it('treats a broken regex as not used instead of crashing the win screen', () => {
    const [t] = evaluateTechniques(challenge([{ id: 'bad', label: '', pattern: '(', example: '' }]), keys('(('))
    expect(t.used).toBe(false)
  })
})

describe('findInefficiencies', () => {
  it('finds nothing in a tidy solution', () => {
    expect(ids(keys('3jdw'))).toEqual([])
  })

  it('flags four or more of the same hjkl key in a row', () => {
    expect(ids(keys('jjj'))).toEqual([])
    expect(ids(keys('jjjj'))).toEqual(['repeated-motion'])
    expect(ids(keys('jkjk'))).toEqual([])
  })

  it('flags three or more x in a row', () => {
    expect(ids(keys('xx'))).toEqual([])
    expect(ids(keys('xxx'))).toEqual(['repeated-x'])
  })

  it('flags dd repeated three or more times', () => {
    expect(ids(keys('dddd'))).toEqual([])
    expect(ids(keys('dddddd'))).toEqual(['repeated-dd'])
  })

  it('flags four separate insert-and-escape round trips', () => {
    const round = ['i', 'a', '<Esc>', 'w']
    expect(ids([...round, ...round, ...round])).toEqual([])
    expect(ids(['i', 'a', '<Esc>', 'i', 'b', '<Esc>', 'i', 'c', '<Esc>', 'i', 'd', '<Esc>'])).toEqual(['repeated-insert'])
  })

  it('can report several patterns at once', () => {
    expect(ids(keys('jjjjxxx'))).toEqual(['repeated-motion', 'repeated-x'])
  })
})
