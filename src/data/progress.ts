import type { BestScore } from '../types'

const PROGRESS_KEY = 'vim-minigolf:best-scores'

function loadAll(): Record<string, BestScore> {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function saveAll(scores: Record<string, BestScore>) {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(scores))
}

export function getBestScore(challengeId: string): BestScore | undefined {
  return loadAll()[challengeId]
}

export function recordScore(challengeId: string, score: BestScore): BestScore {
  const all = loadAll()
  const existing = all[challengeId]
  if (!existing || score.keystrokes < existing.keystrokes) {
    all[challengeId] = score
    saveAll(all)
    return score
  }
  return existing
}

export function getAllBestScores(): Record<string, BestScore> {
  return loadAll()
}
