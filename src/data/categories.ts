import type { CategoryMeta } from '../types'
import ladderStages from './ladder.json'

/** The skill ladder: numbered stages, one concept each, in the order they should be learned. */
export const ladderCategories: CategoryMeta[] = ladderStages.map((stage) => ({
  ...stage,
  kind: 'ladder' as const,
}))

export const categories: CategoryMeta[] = [
  {
    id: 'fill-the-template',
    title: 'Fill the Template',
    description:
      'Edit documents with real gaps to fill in - practice knowing when to type, when to reuse a register, and when to move on.',
    kind: 'course',
  },
  {
    id: 'refactor-and-rename',
    title: 'Refactor & Rename',
    description:
      'Larger code snippets that need consistent, targeted edits - search, substitution, and repeated changes at scale.',
    kind: 'course',
  },
  {
    id: 'prose-editing',
    title: 'Prose Editing',
    description:
      'Restructure and rewrite real paragraphs and lists - combine insert mode with motions instead of retyping everything.',
    kind: 'course',
  },
  {
    id: 'log-diving',
    title: 'Log Diving',
    description:
      'Large, realistic files where scrolling to look for something is the wrong move - search, jump, and repeat instead.',
    kind: 'course',
  },
  {
    id: 'motions',
    title: 'Motions',
    description: 'Move the cursor efficiently with h j k l, word jumps, line jumps, and find.',
    kind: 'drill',
  },
  {
    id: 'words-and-lines',
    title: 'Words & Lines',
    description: 'Insert, append, delete, and rearrange text at the word and line level.',
    kind: 'drill',
  },
  {
    id: 'operators',
    title: 'Operators',
    description: 'Combine change/delete/yank operators with motions and text objects.',
    kind: 'drill',
  },
  {
    id: 'search-and-replace',
    title: 'Search & Replace',
    description: 'Use / search, n/N, and :s substitution to make targeted edits.',
    kind: 'drill',
  },
  {
    id: 'macros-and-registers',
    title: 'Macros & Registers',
    description: 'Record macros and use registers to repeat complex edits efficiently.',
    kind: 'drill',
  },
  ...ladderCategories,
]
