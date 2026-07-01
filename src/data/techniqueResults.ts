import type { Inefficiency, TechniqueResult } from './analysis'

export interface ChallengeAnalysis {
  keystrokes: number
  parKeystrokes: number
  techniques: TechniqueResult[]
  inefficiencies: Inefficiency[]
}

const KEY = 'vim-minigolf:technique-results'

function loadAll(): Record<string, ChallengeAnalysis> {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function saveAll(all: Record<string, ChallengeAnalysis>) {
  localStorage.setItem(KEY, JSON.stringify(all))
}

export function recordAnalysis(challengeId: string, analysis: ChallengeAnalysis) {
  const all = loadAll()
  all[challengeId] = analysis
  saveAll(all)
}

export function getAnalysis(challengeId: string): ChallengeAnalysis | undefined {
  return loadAll()[challengeId]
}

export function getAllAnalyses(): Record<string, ChallengeAnalysis> {
  return loadAll()
}
