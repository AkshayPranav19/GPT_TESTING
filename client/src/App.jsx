import React from 'react'
import { Routes, Route, Link } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import Room from './pages/Room'
import './styles.css'

export default function App() {
  return (
    <div>
      <header className="header">
        <div className="logo">
          <div className="logo-badge">HR</div>
          <div>
            <div>Interview App</div>
            <div style={{fontSize:12, color:'#a8b0d6'}}>Schedule · Video · Hire</div>
          </div>
        </div>
        <nav className="flex">
          <Link to="/">Dashboard</Link>
        </nav>
      </header>
      <main className="container">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/room/:roomId" element={<Room />} />
        </Routes>
      </main>
    </div>
  )
}
