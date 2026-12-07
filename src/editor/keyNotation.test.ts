import { describe, expect, it } from 'vitest'
import { IGNORED_KEYS, normalizeKey } from './keyNotation'

const key = (k: string, ctrlKey = false) => normalizeKey({ key: k, ctrlKey })

describe('normalizeKey', () => {
  it('keeps printable characters as they are, including shifted ones', () => {
    expect(key('j')).toBe('j')
    expect(key('G')).toBe('G')
    expect(key('$')).toBe('$')
    expect(key('<')).toBe('<')
  })

  it('writes named keys in Vim notation', () => {
    expect(key('Escape')).toBe('<Esc>')
    expect(key('Enter')).toBe('<CR>')
    expect(key('Backspace')).toBe('<BS>')
    expect(key('Tab')).toBe('<Tab>')
    expect(key(' ')).toBe('<Space>')
    expect(key('ArrowLeft')).toBe('<Left>')
  })

  it('writes Ctrl combinations as <C-x>', () => {
    expect(key('v', true)).toBe('<C-v>')
    expect(key('a', true)).toBe('<C-a>')
  })

  it('wraps unknown named keys in angle brackets', () => {
    expect(key('F5')).toBe('<F5>')
  })
})

describe('IGNORED_KEYS', () => {
  it('skips modifier keys, which are not presses on their own', () => {
    for (const k of ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock']) expect(IGNORED_KEYS.has(k)).toBe(true)
    expect(IGNORED_KEYS.has('Escape')).toBe(false)
  })
})
