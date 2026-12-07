import { afterEach } from 'vitest'

// Only touch the DOM in jsdom test files; files marked `@vitest-environment node` have none.
if (typeof window !== 'undefined') {
  const { cleanup } = await import('@testing-library/react')

  // jsdom has no layout engine. CodeMirror measures text with these, so give it empty boxes.
  const emptyRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: function* () {} }) as unknown as DOMRectList
  const emptyRect = () => ({ left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0, toJSON() {} }) as DOMRect
  Range.prototype.getClientRects = emptyRects
  Range.prototype.getBoundingClientRect = emptyRect
  Element.prototype.scrollIntoView = () => {}

  afterEach(() => {
    cleanup()
    localStorage.clear()
  })
}
