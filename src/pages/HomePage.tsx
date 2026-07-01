import { Link } from 'react-router-dom'
import { categories } from '../data/categories'
import { getChallengesByCategory } from '../data/challenges'
import { getAllBestScores } from '../data/progress'

export default function HomePage() {
  const bestScores = getAllBestScores()
  const courses = categories.filter((c) => c.kind === 'course')
  const drills = categories.filter((c) => c.kind === 'drill')

  return (
    <div className="page">
      <h1>Vim Minigolf</h1>
      <p className="lede">
        Practice editing real documents with fewer keystrokes. No clock, no pressure - just work
        through a piece of text and pay attention to which moves actually saved you effort.
      </p>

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
