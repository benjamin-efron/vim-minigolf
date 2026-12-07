// Turns browser keydown events into Vim key notation ("g", "$", "<Esc>", "<C-a>"),
// the same notation level files use for parSolution and technique patterns.

/**
 * Keys that don't themselves represent a "press" a golfer is trying to minimize -
 * they only matter in combination with the key that follows.
 */
export const IGNORED_KEYS: ReadonlySet<string> = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'AltGraph'])

const NAMED_KEYS: Record<string, string> = {
  Escape: '<Esc>',
  Enter: '<CR>',
  Backspace: '<BS>',
  Tab: '<Tab>',
  ArrowUp: '<Up>',
  ArrowDown: '<Down>',
  ArrowLeft: '<Left>',
  ArrowRight: '<Right>',
  ' ': '<Space>',
}

/** Renders a keydown event in vim's own notation, e.g. "g", "$", "<Esc>", "<C-a>". */
export function normalizeKey(e: Pick<KeyboardEvent, 'key' | 'ctrlKey'>): string {
  const base = NAMED_KEYS[e.key] ?? (e.key.length === 1 ? e.key : `<${e.key}>`)
  if (e.ctrlKey && e.key.length === 1) return `<C-${e.key}>`
  return base
}
