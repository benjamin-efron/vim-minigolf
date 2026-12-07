import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import App from './App'
import { getLadderChallenges } from './data/challenges'
import { recordScore } from './data/progress'

/** Renders the whole app at a URL, the way a visitor would land on it. */
function visit(path: string) {
  window.history.pushState({}, '', path)
  return render(<App />)
}

describe('pages render without crashing', () => {
  it('home page shows ladder progress and continues from the first unsolved level', () => {
    const levels = getLadderChallenges()
    recordScore(levels[0].id, { keystrokes: 3 })
    visit('/')
    expect(screen.getByText(`1 / ${levels.length} levels complete`)).toBeTruthy()
    expect(screen.getByRole('link', { name: /Continue/ }).getAttribute('href')).toBe(`/challenge/${levels[1].id}`)
  })

  it('a ladder stage page lists its levels and links to the next stage', () => {
    visit('/category/ladder-01-hjkl')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('1. Move with h j k l')
    expect(screen.getByRole('link', { name: /Next stage: 2\./ })).toBeTruthy()
  })

  it('an unknown category says so', () => {
    visit('/category/nope')
    expect(screen.getByText('Unknown category.')).toBeTruthy()
  })

  it('a ladder level shows its par, position and a Next level button', () => {
    visit('/challenge/ladder-01-01')
    const level = getLadderChallenges()[0]
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(level.title)
    expect(screen.getByText(`Par: ${level.parKeystrokes} keystrokes`)).toBeTruthy()
    expect(screen.getByText(/^Level 1 of \d+$/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Next level' })).toBeTruthy()
    expect(document.querySelector('.cm-content')).toBeTruthy()
  })

  it('the last level of a stage offers the next stage', () => {
    const lastOfStage1 = getLadderChallenges().filter((c) => c.category === 'ladder-01-hjkl').at(-1)!
    visit(`/challenge/${lastOfStage1.id}`)
    expect(screen.getByRole('button', { name: 'Next stage' })).toBeTruthy()
  })

  it('an unknown level says so', () => {
    visit('/challenge/nope')
    expect(screen.getByText('Unknown challenge.')).toBeTruthy()
  })

  it('the import page renders its template', () => {
    visit('/import')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Import challenges')
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toContain('"parKeystrokes"')
  })
})
