import type { Challenge } from '../types'
import { ladderCategories } from './categories'

const modules = import.meta.glob('./challenges/*.json', { eager: true }) as Record<
  string,
  { default: Challenge[] }
>

export const builtInChallenges: Challenge[] = Object.values(modules)
  .flatMap((mod) => mod.default)
  .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))

const CUSTOM_KEY = 'vim-minigolf:custom-challenges'

export function loadCustomChallenges(): Challenge[] {
  try {
    const raw = localStorage.getItem(CUSTOM_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveCustomChallenges(challenges: Challenge[]) {
  localStorage.setItem(CUSTOM_KEY, JSON.stringify(challenges))
}

export function addCustomChallenges(newOnes: Challenge[]) {
  const existing = loadCustomChallenges()
  const byId = new Map(existing.map((c) => [c.id, c]))
  for (const c of newOnes) byId.set(c.id, c)
  saveCustomChallenges([...byId.values()])
}

export function removeCustomChallenge(id: string) {
  saveCustomChallenges(loadCustomChallenges().filter((c) => c.id !== id))
}

export function getAllChallenges(): Challenge[] {
  return [...builtInChallenges, ...loadCustomChallenges()]
}

export function getChallenge(id: string): Challenge | undefined {
  return getAllChallenges().find((c) => c.id === id)
}

export function getChallengesByCategory(categoryId: string): Challenge[] {
  return getAllChallenges().filter((c) => c.category === categoryId)
}

/** Every ladder level in order: stage 1 level 1, stage 1 level 2, ... stage 2 level 1, ... */
export function getLadderChallenges(): Challenge[] {
  return ladderCategories.flatMap((stage) => getChallengesByCategory(stage.id))
}

export function validateChallenge(value: unknown): value is Challenge {
  if (typeof value !== 'object' || value === null) return false
  const c = value as Record<string, unknown>
  return (
    typeof c.id === 'string' &&
    typeof c.title === 'string' &&
    typeof c.description === 'string' &&
    typeof c.category === 'string' &&
    (c.difficulty === 'easy' || c.difficulty === 'medium' || c.difficulty === 'hard') &&
    typeof c.startText === 'string' &&
    typeof c.endText === 'string' &&
    typeof c.parKeystrokes === 'number'
  )
}
