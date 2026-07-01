export type Difficulty = 'easy' | 'medium' | 'hard'

export interface Challenge {
  id: string
  title: string
  description: string
  category: string
  difficulty: Difficulty
  startText: string
  endText: string
  parKeystrokes: number
  hint?: string
}

export type CategoryKind = 'course' | 'drill'

export interface CategoryMeta {
  id: string
  title: string
  description: string
  kind: CategoryKind
}

export interface BestScore {
  keystrokes: number
}
