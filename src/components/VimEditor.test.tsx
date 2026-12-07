import { describe, expect, it, vi } from 'vitest'
import { act, render } from '@testing-library/react'
import VimEditor from './VimEditor'

/** Presses one key on the editor the way a browser would: a keydown on CodeMirror's content. */
function press(container: HTMLElement, key: string, init: KeyboardEventInit = {}) {
  const content = container.querySelector('.cm-content')
  if (!content) throw new Error('editor not rendered')
  act(() => {
    content.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))
  })
}

/** The live keystroke counter above the editor. */
const shownCount = (container: HTMLElement) => container.querySelector('.vim-editor-stats strong')?.textContent

function setup(startText: string, endText: string) {
  const onWin = vi.fn()
  const { container } = render(<VimEditor startText={startText} endText={endText} onWin={onWin} />)
  return { container, onWin }
}

describe('VimEditor', () => {
  it('counts a keystroke for each press and shows the count', () => {
    const { container, onWin } = setup('abc', 'never')
    press(container, 'l')
    press(container, 'l')
    expect(shownCount(container)).toBe('2')
    expect(onWin).not.toHaveBeenCalled()
  })

  it('ignores modifier keys on their own', () => {
    const { container } = setup('abc', 'never')
    press(container, 'Shift')
    press(container, 'Control')
    press(container, 'l')
    expect(shownCount(container)).toBe('1')
  })

  it('calls onWin the moment the text matches the target, with the keys in Vim notation', () => {
    const { container, onWin } = setup('abc', 'bc')
    press(container, 'x')
    expect(onWin).toHaveBeenCalledTimes(1)
    expect(onWin).toHaveBeenCalledWith({ keystrokes: 1, log: ['x'] })
  })

  it('stops counting after the win', () => {
    const { container, onWin } = setup('abc', 'bc')
    press(container, 'x')
    press(container, 'x')
    expect(onWin).toHaveBeenCalledTimes(1)
    expect(shownCount(container)).toBe('1')
  })
})
