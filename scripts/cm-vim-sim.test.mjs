// @vitest-environment node
// The headless editor that `npm run validate` replays par solutions in. If an upgrade of
// CodeMirror or codemirror-vim changes how keys behave, these catch it before level checks
// start failing for confusing reasons.
import { describe, expect, it } from 'vitest'
import { simulate, tokenize } from './cm-vim-sim.mjs'

const finalText = (start, keys) => simulate(start, keys).states.at(-1)

describe('tokenize', () => {
  it('splits plain keys one per press', () => {
    expect(tokenize('dw')).toEqual(['d', 'w'])
  })

  it('keeps named keys together', () => {
    expect(tokenize('ifoo<Esc>')).toEqual(['i', 'f', 'o', 'o', '<Esc>'])
    expect(tokenize('<C-v>jd')).toEqual(['<C-v>', 'j', 'd'])
    expect(tokenize(':s/a/b/<CR>')).toHaveLength(8)
  })

  it('reads <lt> as a literal <', () => {
    expect(tokenize('i<lt>')).toEqual(['i', '<'])
  })

  it('treats an unknown <...> as separate characters', () => {
    expect(tokenize('<x>')).toEqual(['<', 'x', '>'])
  })
})

describe('simulate', () => {
  it('records the text after every key', () => {
    const { states, errors } = simulate('abc', 'xx')
    expect(states).toEqual(['bc', 'c'])
    expect(errors).toEqual([])
  })

  it.each([
    ['delete a word', 'one two', 'dw', 'two'],
    ['change inside a word', 'one two', 'wciwfoo<Esc>', 'one foo'],
    ['delete a line', 'a\nb\nc', 'jdd', 'a\nc'],
    ['count before a motion', 'abcdef', '3x', 'def'],
    ['search and substitute', 'cat cat', ':s/cat/dog/g<CR>', 'dog dog'],
    ['repeat with dot', 'a b c d', 'dw..', 'd'],
    ['visual block', 'ab\nab', '<C-v>jd', 'b\nb'],
    ['macro', 'a\na', 'qqA!<Esc>jq@q', 'a!\na!'],
  ])('%s', (_name, start, keys, expected) => {
    expect(finalText(start, keys)).toBe(expected)
  })
})
