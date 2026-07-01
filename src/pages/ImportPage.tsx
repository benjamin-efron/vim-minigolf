import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Challenge } from '../types'
import {
  addCustomChallenges,
  loadCustomChallenges,
  removeCustomChallenge,
  validateChallenge,
} from '../data/challenges'

const TEMPLATE = `[
  {
    "id": "custom-1",
    "title": "My challenge",
    "description": "Describe the skill this exercises.",
    "category": "motions",
    "difficulty": "easy",
    "startText": "before",
    "endText": "after",
    "parKeystrokes": 5,
    "hint": "Optional hint text."
  }
]`

export default function ImportPage() {
  const [text, setText] = useState(TEMPLATE)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [customChallenges, setCustomChallenges] = useState<Challenge[]>(loadCustomChallenges())

  function handleImport() {
    setError(null)
    setMessage(null)
    let parsed: unknown
    try {
      parsed = JSON.parse(text)
    } catch {
      setError('That is not valid JSON.')
      return
    }
    const list = Array.isArray(parsed) ? parsed : [parsed]
    const invalid = list.filter((item) => !validateChallenge(item))
    if (invalid.length > 0) {
      setError(
        `${invalid.length} challenge(s) are missing required fields (id, title, description, category, difficulty, startText, endText, parKeystrokes).`,
      )
      return
    }
    const valid = list as Challenge[]
    addCustomChallenges(valid)
    setCustomChallenges(loadCustomChallenges())
    setMessage(`Imported ${valid.length} challenge(s).`)
  }

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    file.text().then(setText)
    e.target.value = ''
  }

  function handleRemove(id: string) {
    removeCustomChallenge(id)
    setCustomChallenges(loadCustomChallenges())
  }

  return (
    <div className="page">
      <Link to="/" className="back-link">
        &larr; All categories
      </Link>
      <h1>Import challenges</h1>
      <p className="lede">
        Paste or upload a JSON array of challenges to add them to the site without redeploying.
        They are stored in your browser's local storage, so they are only visible to you on this
        device. Use an existing category id (see the home page) to slot them alongside the
        built-in challenges, or invent a new one.
      </p>
      <textarea
        className="import-textarea"
        value={text}
        onChange={(e) => setText(e.target.value)}
        spellCheck={false}
        rows={16}
      />
      <div className="challenge-actions">
        <button type="button" onClick={handleImport}>
          Import
        </button>
        <label className="file-upload-label">
          Upload JSON file
          <input type="file" accept="application/json" onChange={handleFile} hidden />
        </label>
      </div>
      {error && <p className="error-text">{error}</p>}
      {message && <p className="success-text">{message}</p>}

      {customChallenges.length > 0 && (
        <>
          <h2>Your imported challenges</h2>
          <ul className="challenge-list">
            {customChallenges.map((c) => (
              <li key={c.id}>
                <div className="challenge-row">
                  <span className={`difficulty-badge difficulty-${c.difficulty}`}>
                    {c.difficulty}
                  </span>
                  <span className="challenge-title">{c.title}</span>
                  <span className="challenge-par">{c.category}</span>
                  <button type="button" onClick={() => handleRemove(c.id)}>
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
