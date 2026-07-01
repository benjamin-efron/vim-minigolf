import { BrowserRouter, Link, Route, Routes, useParams } from 'react-router-dom'
import HomePage from './pages/HomePage'
import CategoryPage from './pages/CategoryPage'
import ChallengePage from './pages/ChallengePage'
import ImportPage from './pages/ImportPage'
import './App.css'

function ChallengeRoute() {
  const { challengeId } = useParams<{ challengeId: string }>()
  return <ChallengePage key={challengeId} />
}

function CategoryRoute() {
  const { categoryId } = useParams<{ categoryId: string }>()
  return <CategoryPage key={categoryId} />
}

function App() {
  return (
    <BrowserRouter>
      <header className="site-header">
        <Link to="/" className="brand">
          Vim Minigolf
        </Link>
        <nav>
          <Link to="/import">Import challenges</Link>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/category/:categoryId" element={<CategoryRoute />} />
          <Route path="/challenge/:challengeId" element={<ChallengeRoute />} />
          <Route path="/import" element={<ImportPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}

export default App
