import { useCallback, useEffect, useRef, useState } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import type { EditorView } from '@codemirror/view'
import { vim } from '@replit/codemirror-vim'
import { IGNORED_KEYS, normalizeKey } from '../editor/keyNotation'

export interface EditorStats {
  keystrokes: number
  /** Keystrokes in vim notation (e.g. "g", "g", "<Esc>", "<C-a>"), in press order. */
  log: string[]
}

interface VimEditorProps {
  startText: string
  endText: string
  onWin: (stats: EditorStats) => void
}

export default function VimEditor({ startText, endText, onWin }: VimEditorProps) {
  const [keystrokes, setKeystrokes] = useState(0)

  const keystrokesRef = useRef(0)
  const logRef = useRef<string[]>([])
  const wonRef = useRef(false)
  const domRef = useRef<HTMLElement | null>(null)

  const handleKeydown = useCallback((e: KeyboardEvent) => {
    if (wonRef.current || IGNORED_KEYS.has(e.key)) return
    keystrokesRef.current += 1
    logRef.current.push(normalizeKey(e))
    setKeystrokes(keystrokesRef.current)
  }, [])

  const handleCreateEditor = useCallback(
    (view: EditorView) => {
      domRef.current = view.dom
      view.dom.addEventListener('keydown', handleKeydown, true)
    },
    [handleKeydown],
  )

  useEffect(() => {
    return () => {
      domRef.current?.removeEventListener('keydown', handleKeydown, true)
    }
  }, [handleKeydown])

  const handleChange = useCallback(
    (value: string) => {
      if (wonRef.current) return
      if (value === endText) {
        wonRef.current = true
        onWin({ keystrokes: keystrokesRef.current, log: logRef.current })
      }
    },
    [endText, onWin],
  )

  return (
    <div className="vim-editor">
      <div className="vim-editor-stats">
        <span>
          Keystrokes: <strong>{keystrokes}</strong>
        </span>
      </div>
      <CodeMirror
        value={startText}
        onChange={handleChange}
        onCreateEditor={handleCreateEditor}
        extensions={[vim()]}
        basicSetup={{ lineNumbers: true, foldGutter: false }}
        autoFocus
      />
    </div>
  )
}
