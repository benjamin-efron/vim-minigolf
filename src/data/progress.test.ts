import { describe, expect, it } from 'vitest'
import { getAllBestScores, getBestScore, recordScore } from './progress'
import { getAllAnalyses, getAnalysis, recordAnalysis } from './techniqueResults'

describe('best scores', () => {
  it('records the first score for a level', () => {
    expect(getBestScore('a')).toBeUndefined()
    expect(recordScore('a', { keystrokes: 12 })).toEqual({ keystrokes: 12 })
    expect(getBestScore('a')).toEqual({ keystrokes: 12 })
  })

  it('keeps the lower score and ignores worse or equal attempts', () => {
    recordScore('a', { keystrokes: 12 })
    expect(recordScore('a', { keystrokes: 15 })).toEqual({ keystrokes: 12 })
    expect(recordScore('a', { keystrokes: 12 })).toEqual({ keystrokes: 12 })
    expect(recordScore('a', { keystrokes: 9 })).toEqual({ keystrokes: 9 })
    expect(getBestScore('a')).toEqual({ keystrokes: 9 })
  })

  it('keeps scores for different levels apart', () => {
    recordScore('a', { keystrokes: 3 })
    recordScore('b', { keystrokes: 4 })
    expect(getAllBestScores()).toEqual({ a: { keystrokes: 3 }, b: { keystrokes: 4 } })
  })

  it('survives corrupted storage instead of crashing the app', () => {
    localStorage.setItem('vim-minigolf:best-scores', '{not json')
    expect(getAllBestScores()).toEqual({})
    expect(recordScore('a', { keystrokes: 5 })).toEqual({ keystrokes: 5 })
  })
})

describe('technique results', () => {
  const analysis = { keystrokes: 10, parKeystrokes: 8, techniques: [], inefficiencies: [] }

  it('stores the latest analysis per level, replacing the previous one', () => {
    recordAnalysis('a', analysis)
    recordAnalysis('a', { ...analysis, keystrokes: 11 })
    expect(getAnalysis('a')?.keystrokes).toBe(11)
    expect(Object.keys(getAllAnalyses())).toEqual(['a'])
  })

  it('survives corrupted storage', () => {
    localStorage.setItem('vim-minigolf:technique-results', 'oops')
    expect(getAllAnalyses()).toEqual({})
  })
})
