import { useMemo, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { categories } from '../data/categories'
import { getChallenge, getChallengesByCategory } from '../data/challenges'
import { recordScore, getBestScore } from '../data/progress'
import VimEditor, { type EditorStats } from '../components/VimEditor'

export default function ChallengePage() {
  const { challengeId } = useParams<{ challengeId: string }>()
  const navigate = useNavigate()
  const challenge = challengeId ? getChallenge(challengeId) : undefined

  const [attempt, setAttempt] = useState(0)
  const [winStats, setWinStats] = useState<EditorStats | null>(null)
  const [best, setBest] = useState(() => (challenge ? getBestScore(challenge.id) : undefined))

  const siblings = useMemo(
    () => (challenge ? getChallengesByCategory(challenge.category) : []),
    [challenge],
  )
  const category = categories.find((c) => c.id === challenge?.category)

  if (!challenge) {
    return (
      <div className="page">
        <p>Unknown challenge.</p>
        <Link to="/">Back home</Link>
      </div>
    )
  }

  const nextChallenge = (() => {
    const idx = siblings.findIndex((c) => c.id === challenge.id)
    return idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : undefined
  })()

  function handleWin(stats: EditorStats) {
    setWinStats(stats)
    const updatedBest = recordScore(challenge!.id, stats)
    setBest(updatedBest)
  }

  function handleReset() {
    setWinStats(null)
    setAttempt((a) => a + 1)
  }

  return (
    <div className="page">
      <Link to={`/category/${challenge.category}`} className="back-link">
        &larr; {category?.title ?? 'Back'}
      </Link>
      <h1>{challenge.title}</h1>
      <p className="lede">{challenge.description}</p>
      <div className="challenge-meta">
        <span className={`difficulty-badge difficulty-${challenge.difficulty}`}>
          {challenge.difficulty}
        </span>
        <span>Par: {challenge.parKeystrokes} keystrokes</span>
        {best && <span>Your best: {best.keystrokes} keystrokes</span>}
      </div>

      <div className="target-panel">
        <div className="target-label">Target</div>
        <pre className="target-text">{challenge.endText}</pre>
      </div>

      <VimEditor
        key={attempt}
        startText={challenge.startText}
        endText={challenge.endText}
        onWin={handleWin}
      />

      {challenge.hint && (
        <details className="hint">
          <summary>Hint</summary>
          <p>{challenge.hint}</p>
        </details>
      )}

      <div className="challenge-actions">
        <button type="button" onClick={handleReset}>
          Reset
        </button>
        {nextChallenge && (
          <button type="button" onClick={() => navigate(`/challenge/${nextChallenge.id}`)}>
            Next challenge
          </button>
        )}
      </div>

      {winStats && (
        <div className="win-banner">
          <h2>Nice work!</h2>
          <p>
            {winStats.keystrokes} keystrokes
            {' - '}
            {winStats.keystrokes <= challenge.parKeystrokes
              ? 'at or under par!'
              : `${winStats.keystrokes - challenge.parKeystrokes} over par`}
          </p>
        </div>
      )}
    </div>
  )
}
