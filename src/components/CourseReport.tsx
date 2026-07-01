import type { Challenge } from '../types'
import { getAllAnalyses } from '../data/techniqueResults'

interface CourseReportProps {
  challenges: Challenge[]
}

export default function CourseReport({ challenges }: CourseReportProps) {
  const analyses = getAllAnalyses()
  const completed = challenges.filter((c) => analyses[c.id])
  if (completed.length === 0) return null

  const totalKeystrokes = completed.reduce((sum, c) => sum + analyses[c.id].keystrokes, 0)
  const totalPar = completed.reduce((sum, c) => sum + analyses[c.id].parKeystrokes, 0)

  const missed = completed.flatMap((c) =>
    analyses[c.id].techniques
      .filter((t) => !t.used)
      .map((t) => ({ ...t, challengeTitle: c.title })),
  )
  const inefficiencies = completed.flatMap((c) =>
    analyses[c.id].inefficiencies.map((i) => ({ ...i, challengeTitle: c.title })),
  )

  return (
    <div className="course-report">
      <h2>Course report</h2>
      <p className="course-report-summary">
        {completed.length} / {challenges.length} steps complete &middot; {totalKeystrokes} keystrokes total (
        {totalKeystrokes <= totalPar ? 'at or under par' : `${totalKeystrokes - totalPar} over par`})
      </p>

      {missed.length === 0 && inefficiencies.length === 0 && (
        <p className="course-report-clean">
          You used every technique this course was built around. Nice.
        </p>
      )}

      {missed.length > 0 && (
        <div className="course-report-section">
          <h3>Tools you didn't reach for</h3>
          <ul className="technique-list">
            {missed.map((m, i) => (
              <li key={`${m.challengeTitle}-${m.id}-${i}`} className="technique-item technique-missed">
                <div className="technique-item-head">
                  <span className="technique-label">{m.label}</span>
                  <span className="technique-source">in "{m.challengeTitle}"</span>
                </div>
                <p className="technique-example">{m.example}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {inefficiencies.length > 0 && (
        <div className="course-report-section">
          <h3>Patterns worth tightening up</h3>
          <ul className="technique-list">
            {inefficiencies.map((ineff, i) => (
              <li key={`${ineff.challengeTitle}-${ineff.id}-${i}`} className="technique-item technique-missed">
                <div className="technique-item-head">
                  <span className="technique-label">{ineff.message}</span>
                  <span className="technique-source">in "{ineff.challengeTitle}"</span>
                </div>
                <p className="technique-example">{ineff.example}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
