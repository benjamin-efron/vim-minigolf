import { useMemo, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { categories } from '../data/categories'
import { getChallenge, getChallengesByCategory, getLadderChallenges } from '../data/challenges'
import { recordScore, getBestScore } from '../data/progress'
import { evaluateTechniques, findInefficiencies, type Inefficiency, type TechniqueResult } from '../data/analysis'
import { recordAnalysis } from '../data/techniqueResults'
import VimEditor, { type EditorStats } from '../components/VimEditor'
import CourseReport from '../components/CourseReport'

interface WinResult {
  keystrokes: number
  techniques: TechniqueResult[]
  inefficiencies: Inefficiency[]
}

export default function ChallengePage() {
  const { challengeId } = useParams<{ challengeId: string }>()
  const navigate = useNavigate()
  const challenge = challengeId ? getChallenge(challengeId) : undefined

  const [attempt, setAttempt] = useState(0)
  const [winResult, setWinResult] = useState<WinResult | null>(null)
  const [showHint, setShowHint] = useState(false)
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

  const isLadder = category?.kind === 'ladder'
  const positionInCategory = siblings.findIndex((c) => c.id === challenge.id)
  // On the ladder, "next" runs straight on into the next stage.
  const sequence = isLadder ? getLadderChallenges() : siblings
  const nextChallenge = (() => {
    const idx = sequence.findIndex((c) => c.id === challenge.id)
    return idx >= 0 && idx < sequence.length - 1 ? sequence[idx + 1] : undefined
  })()
  const nextStartsNewStage = isLadder && nextChallenge !== undefined && nextChallenge.category !== challenge.category
  const isLastInCourse = !nextChallenge && category?.kind === 'course'

  function handleWin(stats: EditorStats) {
    const techniques = evaluateTechniques(challenge!, stats.log)
    const inefficiencies = findInefficiencies(stats.log)
    setWinResult({ keystrokes: stats.keystrokes, techniques, inefficiencies })
    const updatedBest = recordScore(challenge!.id, { keystrokes: stats.keystrokes })
    setBest(updatedBest)
    recordAnalysis(challenge!.id, {
      keystrokes: stats.keystrokes,
      parKeystrokes: challenge!.parKeystrokes,
      techniques,
      inefficiencies,
    })
  }

  function handleReset() {
    setWinResult(null)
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
        {isLadder && positionInCategory >= 0 && (
          <span>
            Level {positionInCategory + 1} of {siblings.length}
          </span>
        )}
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
        <div className="hint-panel">
          <button type="button" className="hint-toggle" onClick={() => setShowHint((s) => !s)}>
            {showHint ? 'Hide hint' : 'Show hint'}
          </button>
          {showHint && <p className="hint-text">{challenge.hint}</p>}
        </div>
      )}

      <div className="challenge-actions">
        <button type="button" onClick={handleReset}>
          Reset
        </button>
        {nextChallenge && (
          <button type="button" onClick={() => navigate(`/challenge/${nextChallenge.id}`)}>
            {nextStartsNewStage ? 'Next stage' : isLadder ? 'Next level' : 'Next challenge'}
          </button>
        )}
      </div>

      {winResult && (
        <div className="win-banner">
          <h2>Nice work!</h2>
          <p>
            {winResult.keystrokes} keystrokes
            {' - '}
            {winResult.keystrokes <= challenge.parKeystrokes
              ? 'at or under par!'
              : `${winResult.keystrokes - challenge.parKeystrokes} over par`}
          </p>

          {challenge.parSolution && (
            <p className="par-route">
              One way to make par: <code>{challenge.parSolution}</code>
            </p>
          )}

          {winResult.techniques.length > 0 && (
            <div className="technique-checklist">
              <h3>Technique check</h3>
              <ul className="technique-list">
                {winResult.techniques.map((t) => (
                  <li
                    key={t.id}
                    className={`technique-item ${t.used ? 'technique-used' : 'technique-missed'}`}
                  >
                    <div className="technique-item-head">
                      <span className="technique-status">{t.used ? '✓' : '⚠'}</span>
                      <span className="technique-label">{t.label}</span>
                    </div>
                    {!t.used && <p className="technique-example">{t.example}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {winResult.inefficiencies.length > 0 && (
            <div className="technique-checklist">
              <h3>Worth tightening up</h3>
              <ul className="technique-list">
                {winResult.inefficiencies.map((ineff) => (
                  <li key={ineff.id} className="technique-item technique-missed">
                    <div className="technique-item-head">
                      <span className="technique-status">{'⚠'}</span>
                      <span className="technique-label">{ineff.message}</span>
                    </div>
                    <p className="technique-example">{ineff.example}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {isLastInCourse && winResult && <CourseReport challenges={siblings} />}
    </div>
  )
}
