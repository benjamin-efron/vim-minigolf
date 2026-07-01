import type { Challenge, Technique } from '../types'

export interface TechniqueResult extends Technique {
  used: boolean
}

export interface Inefficiency {
  id: string
  message: string
  example: string
}

/** Joins normalized keystroke tokens into one string that technique/inefficiency patterns match against. */
function toKeystrokeString(log: string[]): string {
  return log.join('')
}

export function evaluateTechniques(challenge: Challenge, log: string[]): TechniqueResult[] {
  if (!challenge.techniques || challenge.techniques.length === 0) return []
  const combined = toKeystrokeString(log)
  return challenge.techniques.map((technique) => {
    let used = false
    try {
      used = new RegExp(technique.pattern).test(combined)
    } catch {
      used = false
    }
    return { ...technique, used }
  })
}

const REPEATED_MOTION = /([hjkl])\1{3,}/
const REPEATED_DELETE_CHAR = /x{3,}/
const REPEATED_LINE_DELETE = /(dd){3,}/
const REPEATED_INSERT_ESCAPE = /(i[^<]*<Esc>){4,}/

/** Generic, challenge-agnostic inefficiency checks based on repeated raw keystroke patterns. */
export function findInefficiencies(log: string[]): Inefficiency[] {
  const combined = toKeystrokeString(log)
  const found: Inefficiency[] = []

  if (REPEATED_MOTION.test(combined)) {
    found.push({
      id: 'repeated-motion',
      message: 'You pressed the same movement key several times in a row.',
      example: 'A count covers the same ground in one command, e.g. 5j instead of jjjjj.',
    })
  }

  if (REPEATED_DELETE_CHAR.test(combined)) {
    found.push({
      id: 'repeated-x',
      message: 'You pressed x several times in a row to delete characters one at a time.',
      example: 'A count or operator does it in one shot, e.g. 3x or dw.',
    })
  }

  if (REPEATED_LINE_DELETE.test(combined)) {
    found.push({
      id: 'repeated-dd',
      message: 'You repeated dd several times to delete multiple lines.',
      example: 'A count before the operator deletes them all at once, e.g. 3dd.',
    })
  }

  if (REPEATED_INSERT_ESCAPE.test(combined)) {
    found.push({
      id: 'repeated-insert',
      message: 'You entered and left insert mode many separate times for small edits.',
      example: 'Batching nearby edits into one insert-mode pass (or using . to repeat a change) saves the round trips.',
    })
  }

  return found
}
