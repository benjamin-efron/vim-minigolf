export type Difficulty = 'easy' | 'medium' | 'hard'

export interface Technique {
  id: string
  label: string
  /** Regex source tested against the normalized keystroke notation string, e.g. "ggVGd" or "ci(world<Esc>". */
  pattern: string
  /** Short "command - what it does" line shown when the technique was missed. */
  example: string
}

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
  /** Techniques this challenge is designed to exercise, used for post-solve feedback. */
  techniques?: Technique[]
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
