// Headless simulator: runs a key sequence through the same editor stack the app
// uses (CodeMirror 6 + @replit/codemirror-vim + @uiw basic setup) inside jsdom.
import { JSDOM } from 'jsdom'

const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true })
const g = globalThis
for (const k of Object.getOwnPropertyNames(dom.window)) {
  if (k in g) continue
  try { Object.defineProperty(g, k, { value: dom.window[k], configurable: true, writable: true }) } catch { /* ignore */ }
}
for (const k of ['window', 'document', 'navigator']) {
  Object.defineProperty(g, k, { value: dom.window[k], configurable: true, writable: true })
}
g.window = dom.window
dom.window.Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: function* () {} })
dom.window.Range.prototype.getBoundingClientRect = () => ({ left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 })
dom.window.Element.prototype.scrollIntoView = () => {}

const { EditorState } = await import('@codemirror/state')
const { EditorView } = await import('@codemirror/view')
const { vim, getCM, Vim, CodeMirror } = await import('@replit/codemirror-vim')

// jsdom has no layout, so CodeMirror's pixel-based vertical movement is meaningless here.
// In a real browser with plain monospace text (no wrapping), moving by lines keeps the
// character column, which is what this stand-in does.
CodeMirror.prototype.findPosV = function (start, amount) {
  const line = Math.max(this.firstLine(), Math.min(this.lastLine(), start.line + Math.round(amount)))
  return { line, ch: start.ch }
}
const { basicSetup } = await import('@uiw/codemirror-extensions-basic-setup')

/** Splits vim notation ("ciwfoo<Esc>") into one token per keypress. */
export function tokenize(keys) {
  const out = []
  for (let i = 0; i < keys.length; i++) {
    if (keys[i] === '<') {
      const m = /^<(Esc|CR|BS|Tab|Space|lt|C-[a-z])>/.exec(keys.slice(i))
      if (m) { out.push(m[0] === '<lt>' ? '<' : m[0]); i += m[0].length - 1; continue }
    }
    out.push(keys[i])
  }
  return out
}

const KEY_EVENT = {
  '<Esc>': { key: 'Escape', code: 'Escape', keyCode: 27 },
  '<CR>': { key: 'Enter', code: 'Enter', keyCode: 13 },
  '<BS>': { key: 'Backspace', code: 'Backspace', keyCode: 8 },
  '<Tab>': { key: 'Tab', code: 'Tab', keyCode: 9 },
  '<Space>': { key: ' ', code: 'Space', keyCode: 32 },
}

function eventInit(token) {
  if (KEY_EVENT[token]) return { ...KEY_EVENT[token] }
  const m = /^<C-([a-z])>$/.exec(token)
  if (m) return { key: m[1], ctrlKey: true, keyCode: m[1].toUpperCase().charCodeAt(0), code: 'Key' + m[1].toUpperCase() }
  return { key: token, keyCode: token.toUpperCase().charCodeAt(0), shiftKey: token !== token.toLowerCase() }
}

function typeText(view, text) {
  const { from, to } = view.state.selection.main
  const handlers = view.state.facet(EditorView.inputHandler)
  const insert = () => view.state.update(view.state.replaceSelection(text), { userEvent: 'input.type' })
  for (const h of handlers) if (h(view, from, to, text, insert)) return
  view.dispatch(insert())
}

/**
 * Runs keys from a fresh editor holding startText (cursor at the top, like the app).
 * Returns the document after every keypress, so a caller can find where it first
 * matches the target - the app counts a win the moment the text matches.
 */
export function simulate(startText, keys) {
  const parent = document.createElement('div')
  document.body.appendChild(parent)
  const view = new EditorView({
    state: EditorState.create({
      doc: startText,
      extensions: [vim(), basicSetup({ lineNumbers: true, foldGutter: false })],
    }),
    parent,
  })
  view.focus()
  const states = []
  const errors = []
  for (const token of tokenize(keys)) {
    const dialogInput = parent.querySelector('.cm-vim-panel input')
    const target = dialogInput ?? view.contentDOM
    const ev = new dom.window.KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...eventInit(token) })
    target.dispatchEvent(ev)
    if (!ev.defaultPrevented) {
      const ch = token === '<Space>' ? ' ' : token.length === 1 ? token : token === '<Tab>' ? '\t' : null
      if (dialogInput && ch !== null) {
        dialogInput.value += ch
        dialogInput.dispatchEvent(new dom.window.Event('input', { bubbles: true }))
        dialogInput.dispatchEvent(new dom.window.KeyboardEvent('keyup', { bubbles: true, ...eventInit(token) }))
      } else if (ch !== null && getCM(view).state.vim.insertMode) {
        typeText(view, ch)
      } else if (token === '<CR>' && getCM(view).state.vim.insertMode) {
        // insert-mode Enter: CodeMirror's own keymap handles it in a browser
        const enter = new dom.window.KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter' })
        view.contentDOM.dispatchEvent(enter)
      } else if (ch !== null) {
        errors.push(`key ${token} was not handled`)
      }
    }
    states.push(view.state.doc.toString())
  }
  view.destroy()
  parent.remove()
  return { states, errors }
}

export { Vim }
