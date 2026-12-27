import { useEffect, useState } from "react";
import { ArrowRight, ChevronDown, Clock3, Home, LogOut, Pill, Plus, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import BrandMark from "../../components/BrandMark";
import { getScenarios } from "../../services/scenariosApi";
import type { ScenarioSummary } from "../../data/scenarios";

function PatientIllustration() {
  return (
    <svg className="scenario-patient" viewBox="0 0 230 190" role="img" aria-label="Illustration of a patient experiencing a headache">
      <defs>
        <linearGradient id="shirtBlue" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#65B9FF"/><stop offset="1" stopColor="#1762C8"/></linearGradient>
        <linearGradient id="skinTone" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#B9784F"/><stop offset="1" stopColor="#875035"/></linearGradient>
      </defs>
      <path d="M18 145c10-52 42-80 93-80s85 31 101 80v45H18z" fill="#D8ECFF"/>
      <path d="M42 190c5-42 25-63 67-63s64 21 70 63z" fill="url(#shirtBlue)"/>
      <path d="M85 112h48v31c-13 12-35 12-48 0z" fill="#9A6040"/>
      <ellipse cx="109" cy="77" rx="42" ry="49" fill="url(#skinTone)"/>
      <path d="M69 76c-7-32 8-57 39-59 31-2 49 18 45 49-11-5-18-15-21-25-12 13-31 21-58 20z" fill="#202B3C"/>
      <path d="M79 74c9-6 18-5 24 0M119 74c8-5 17-4 23 1" fill="none" stroke="#35231D" strokeWidth="5" strokeLinecap="round"/>
      <path d="M84 92c8 8 15 8 22 1M120 93c7 7 14 6 20-1" fill="none" stroke="#4A2C25" strokeWidth="3" strokeLinecap="round"/>
      <path d="M104 112c8 4 15 3 21-2" fill="none" stroke="#653B30" strokeWidth="3" strokeLinecap="round"/>
      <path d="M146 51c-5 16-3 31 7 43 7 8 17 10 25 6-4-18-10-34-32-49z" fill="url(#skinTone)"/>
      <path d="M148 52c-4 17 1 33 15 43" fill="none" stroke="#70432F" strokeWidth="8" strokeLinecap="round"/>
      <path d="M57 32l-12-10M62 18l-4-15M165 22l10-12M178 38l16-4" stroke="#287CE2" strokeWidth="6" strokeLinecap="round"/>
    </svg>
  );
}

function FloatingDecor() {
  return <div className="dashboard-decor" aria-hidden="true">
    <span className="float-plus float-plus--one"><Plus/></span><span className="float-plus float-plus--two"><Plus/></span><span className="float-plus float-plus--three"><Plus/></span>
    <span className="float-capsule float-capsule--one"><i/></span><span className="float-capsule float-capsule--two"><i/></span><span className="float-capsule float-capsule--three"><i/></span>
    <span className="float-orb float-orb--one"/><span className="float-orb float-orb--two"/>
  </div>;
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [scenarios, setScenarios] = useState<ScenarioSummary[]>([]);
  const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
  const [accountOpen, setAccountOpen] = useState(false);
  const user = JSON.parse(sessionStorage.getItem("pharmedu_user") ?? "null");
  const isGuest = user?.accountType === "guest";

  function handleSignOut() {
    sessionStorage.removeItem("pharmedu_user");
    navigate("/");
  }

  useEffect(() => {
    let active = true;
    getScenarios().then((items) => { if (active) setScenarios(items); })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load scenarios."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <main className="dashboard-screen">
    <FloatingDecor/>
    <header className="dashboard-nav page-enter">
      <button className="dashboard-brand-button" onClick={() => navigate("/dashboard")} aria-label="Go to dashboard"><BrandMark compact/></button>
      <div className="dashboard-nav-divider"/>
      <button className="dashboard-nav-link" onClick={() => navigate("/dashboard")}><Home size={21} fill="currentColor"/><span>Dashboard</span></button>
            <div className="dashboard-account-wrap">
        <button className="dashboard-account-button" onClick={() => setAccountOpen((open) => !open)} aria-expanded={accountOpen} aria-label="Open account menu"><span className="account-avatar"><UserRound size={24} fill="white"/></span><ChevronDown size={20}/></button>
        {accountOpen && <div className="account-menu"><div className="account-menu-label">{isGuest ? "Guest demo" : user?.fullName}</div><button onClick={handleSignOut}><LogOut size={17}/> {isGuest ? "Exit demo" : "Sign out"}</button></div>}
      </div>
    </header>

    <section className="dashboard-content page-enter">
      <div className="dashboard-hero"><div className="dashboard-hero-icon"><Pill size={29}/></div><h1>Welcome to <span>PharmEdu</span></h1><p>Choose a scenario and start practising.</p></div>
      <section className="scenario-section" aria-labelledby="scenario-heading">
        <div className="scenario-section-heading"><h2 id="scenario-heading">Available scenarios</h2><span className="scenario-count">{loading ? "Loading…" : `${scenarios.filter((s) => s.available).length} ${scenarios.filter((s) => s.available).length === 1 ? "scenario" : "scenarios"}`}</span></div>
        {loading && <div className="dashboard-state-card" role="status"><span className="loading-spinner"/>Loading available scenarios…</div>}
        {!loading && error && <div className="dashboard-state-card dashboard-error" role="alert"><p>{error}</p><button className="text-action" onClick={() => window.location.reload()}>Try again <ArrowRight size={16}/></button></div>}
        {!loading && !error && scenarios.length === 0 && <div className="dashboard-state-card">No scenarios are available right now. Please check back soon.</div>}
        {!loading && !error && scenarios.length > 0 && <div className="scenario-list">{scenarios.map((scenario, index) => <article className={`scenario-card ${scenario.available ? "" : "scenario-card--disabled"}`} key={scenario.scenarioId} style={{ animationDelay: `${index * 120}ms` }}>
          <div className="scenario-artwork"><PatientIllustration/></div><div className="scenario-divider"/>
          <div className="scenario-copy"><span className="scenario-category">{scenario.category.replace(/_/g, " ")}</span><h3>{scenario.title}</h3><p>{scenario.description}</p>
            <div className="scenario-meta"><span><Clock3 size={15}/> {scenario.estimatedMinutes} min</span><span className="difficulty-dots" aria-label={`Difficulty ${scenario.difficulty} out of 5`}>{Array.from({length:5},(_,i)=><i key={i} className={i < scenario.difficulty ? "active" : ""}/>)}<small>Level {scenario.difficulty}</small></span></div>
          </div><div className="scenario-action-wrap"><button className="primary-button scenario-start-button" disabled={!scenario.available} onClick={() => navigate(`/scenario/${scenario.scenarioId}`)}>{scenario.available ? "Start scenario" : "Coming soon"}{scenario.available && <ArrowRight size={21}/>}</button></div>
        </article>)}</div>}
        <div className="coming-soon-banner"><span className="coming-soon-icon"><Plus size={26} strokeWidth={4}/></span><strong>More scenarios coming soon</strong><span className="coming-spark coming-spark--left">✦</span><span className="coming-spark coming-spark--right">✦</span></div>
      </section>
    </section>
    <footer className="dashboard-footer">PHARMEDU <span>•</span> PRACTISE WITH PURPOSE</footer>
  </main>;
}
