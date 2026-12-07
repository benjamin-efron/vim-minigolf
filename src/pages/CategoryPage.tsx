import { Link, useParams } from 'react-router-dom'
import { categories, ladderCategories } from '../data/categories'
import { getChallengesByCategory } from '../data/challenges'
import { getAllBestScores } from '../data/progress'

export default function CategoryPage() {
  const { categoryId } = useParams<{ categoryId: string }>()
  const category = categories.find((c) => c.id === categoryId)
  const challenges = getChallengesByCategory(categoryId ?? '')
  const bestScores = getAllBestScores()

  const stageIndex = ladderCategories.findIndex((c) => c.id === categoryId)
  const nextStage = stageIndex >= 0 ? ladderCategories[stageIndex + 1] : undefined

  if (!category) {
    return (
      <div className="page">
        <p>Unknown category.</p>
        <Link to="/">Back home</Link>
      </div>
    )
  }

  return (
    <div className="page">
      <Link to="/" className="back-link">
        &larr; All categories
      </Link>
      <h1>{category.title}</h1>
      <p className="lede">{category.description}</p>
      <ul className="challenge-list">
        {challenges.map((challenge, index) => {
          const best = bestScores[challenge.id]
          return (
            <li key={challenge.id}>
              <Link to={`/challenge/${challenge.id}`} className="challenge-row">
                {category.kind === 'ladder' && <span className="challenge-number">{index + 1}</span>}
                <span className={`difficulty-badge difficulty-${challenge.difficulty}`}>
                  {challenge.difficulty}
                </span>
                <span className="challenge-title">{challenge.title}</span>
                <span className="challenge-par">par {challenge.parKeystrokes}</span>
                <span className="challenge-best">
                  {best ? `best ${best.keystrokes}` : 'not attempted'}
                </span>
              </Link>
            </li>
          )
        })}
        {challenges.length === 0 && <p>No challenges in this category yet.</p>}
      </ul>
      {nextStage && (
        <Link to={`/category/${nextStage.id}`} className="next-stage-link">
          Next stage: {nextStage.title} &rarr;
        </Link>
      )}
    </div>
  )
}
