import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home.jsx'
import Debate from './pages/Debate.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/d/:shareToken" element={<Debate />} />
    </Routes>
  )
}
