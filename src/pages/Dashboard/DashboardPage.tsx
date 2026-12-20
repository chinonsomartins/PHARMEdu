import { LogOut, Pill } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export default function DashboardPage() {
  const navigate = useNavigate()
  const isGuest = sessionStorage.getItem('pharmedu-demo-mode') === 'guest'
  function exitDemo() {
    sessionStorage.removeItem('pharmedu-demo-mode')
    navigate('/')
  }
  return <main className="dashboard-shell">
    <header className="dashboard-nav">
      <div className="dashboard-brand"><Pill size={25}/> PharmEdu</div>
      <button className="dashboard-exit" onClick={exitDemo} type="button"><LogOut size={17}/>{isGuest ? 'Exit guest demo' : 'Sign out'}</button>
    </header>
    <section className="dashboard-welcome">
      <span className="dashboard-eyebrow">PHARMACY CONSULTATION TRAINING</span>
      <h1>Welcome to PharmEdu</h1>
      <p>Practise gathering patient information and making safer pharmacy decisions through interactive scenarios.</p>
      <article className="scenario-card">
        <div className="scenario-icon"><Pill size={34}/></div>
        <div><span className="scenario-label">AVAILABLE SCENARIO</span><h2>Headache Consultation</h2><p>A patient visits a community pharmacy seeking help with a headache.</p></div>
        <span className="coming-soon">Coming next</span>
      </article>
    </section>
  </main>
}