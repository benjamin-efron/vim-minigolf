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
  /**
   * One key sequence (vim notation, e.g. "wcwfast") that reaches the target in exactly
   * parKeystrokes presses. Shown after a solve and replayed by `npm run validate`.
   */
  parSolution?: string
}

export type CategoryKind = 'course' | 'drill' | 'ladder'

export interface CategoryMeta {
  id: string
  title: string
  description: string
  kind: CategoryKind
}

export interface BestScore {
  keystrokes: number
}
