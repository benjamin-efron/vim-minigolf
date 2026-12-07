import { Link } from 'react-router-dom'
import { categories, ladderCategories } from '../data/categories'
import { getChallengesByCategory, getLadderChallenges } from '../data/challenges'
import { getAllBestScores } from '../data/progress'

export default function HomePage() {
  const bestScores = getAllBestScores()
  const courses = categories.filter((c) => c.kind === 'course')
  const drills = categories.filter((c) => c.kind === 'drill')
  const ladderLevels = getLadderChallenges()
  const ladderDone = ladderLevels.filter((c) => bestScores[c.id]).length
  const nextLadderLevel = ladderLevels.find((c) => !bestScores[c.id])

  return (
    <div className="page">
      <h1>Vim Minigolf</h1>
      <p className="lede">
        Practice editing real documents with fewer keystrokes. No clock, no pressure - just work
        through a piece of text and pay attention to which moves actually saved you effort.
      </p>

      <h2 className="section-heading">Skill Ladder</h2>
      <p className="section-subhead">
        Start here. Short reps that add one idea at a time, from h j k l up to macros. Each stage
        builds on the ones before it.
      </p>
      <div className="ladder-summary">
        <span>
          {ladderDone} / {ladderLevels.length} levels complete
        </span>
        {nextLadderLevel && (
          <Link to={`/challenge/${nextLadderLevel.id}`} className="ladder-continue">
            {ladderDone === 0 ? 'Start the ladder' : 'Continue'} &rarr;
          </Link>
        )}
      </div>
      <ol className="ladder-list">
        {ladderCategories.map((stage) => {
          const challenges = getChallengesByCategory(stage.id)
          const completed = challenges.filter((c) => bestScores[c.id]).length
          const done = challenges.length > 0 && completed === challenges.length
          return (
            <li key={stage.id}>
              <Link to={`/category/${stage.id}`} className={`ladder-row${done ? ' ladder-row-done' : ''}`}>
                <span className="ladder-title">{stage.title}</span>
                <span className="ladder-description">{stage.description}</span>
                <span className="ladder-progress">
                  {completed} / {challenges.length}
                </span>
              </Link>
            </li>
          )
        })}
      </ol>

      <h2 className="section-heading">Courses</h2>
      <p className="section-subhead">
        Longer, realistic edits that combine several skills at once - the main event.
      </p>
      <div className="category-grid course-grid">
        {courses.map((category) => {
          const challenges = getChallengesByCategory(category.id)
          const completed = challenges.filter((c) => bestScores[c.id]).length
          return (
            <Link to={`/category/${category.id}`} key={category.id} className="category-card">
              <h3>{category.title}</h3>
              <p>{category.description}</p>
              <div className="category-card-footer">
                {completed} / {challenges.length} complete
              </div>
            </Link>
          )
        })}
      </div>

      <h2 className="section-heading">Skill Drills</h2>
      <p className="section-subhead">
        Short, focused warm-ups introducing one concept at a time.
      </p>
      <div className="category-grid drill-grid">
        {drills.map((category) => {
          const challenges = getChallengesByCategory(category.id)
          const completed = challenges.filter((c) => bestScores[c.id]).length
          return (
            <Link to={`/category/${category.id}`} key={category.id} className="category-card drill-card">
              <h3>{category.title}</h3>
              <p>{category.description}</p>
              <div className="category-card-footer">
                {completed} / {challenges.length} complete
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
