import { useEffect, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Lightbulb,
  Lock,
  Plus,
  Target,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import BrandMark from "../../components/BrandMark";
import { getAssessment, type AssessmentResult } from "../../services/assessmentApi";
import "../../styles/motion.css";

const IS_MOCK = import.meta.env.VITE_USE_MOCK_DATA !== "false";

const decisionLabels: Record<string, string> = {
  urgent_referral: "Urgent referral",
  routine_gp_appointment: "Routine GP appointment",
  recommend_otc_analgesia: "Recommend OTC analgesia",
  reassure_self_care: "Reassure and self-care",
};

// Same background and navigation bar as the dashboard and briefing pages
function Shell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();

  return (
    <main className="briefing-screen results-screen">
      <div className="dashboard-decor" aria-hidden="true">
        {["one", "two", "three"].map((n) => (
          <span key={n} className={`float-plus float-plus--${n}`}><Plus /></span>
        ))}
        {["one", "two", "three"].map((n) => (
          <span key={n} className={`float-capsule float-capsule--${n}`}><i /></span>
        ))}
        <span className="float-orb float-orb--one" />
        <span className="float-orb float-orb--two" />
      </div>

      <header className="dashboard-nav page-enter">
        <button className="dashboard-brand-button" onClick={() => navigate("/dashboard")} aria-label="Go to dashboard">
          <BrandMark compact />
        </button>
        <div className="dashboard-nav-divider" />
        <button className="dashboard-nav-link briefing-nav-link" onClick={() => navigate("/dashboard")}>
          <ArrowLeft size={19} />
          <span>Dashboard</span>
        </button>
        <span className="briefing-nav-label">ASSESSMENT RESULTS</span>
      </header>

      <section className="briefing-content page-enter">{children}</section>

      <footer className="briefing-footer">
        PHARMEDU <span>•</span> PRACTISE WITH PURPOSE
      </footer>
    </main>
  );
}

function CardHeading({ icon, title, note }: { icon: ReactNode; title: string; note: string }) {
  return (
    <div className="briefing-card-heading">
      <span className="briefing-icon">{icon}</span>
      <div>
        <h2>{title}</h2>
        <p>{note}</p>
      </div>
    </div>
  );
}

export default function ResultsPage() {
  const navigate = useNavigate();
  const { sessionId } = useParams();
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [revealed, setRevealed] = useState<string[]>([]);

  useEffect(() => {
    if (!sessionId) return;
    let active = true;
    setError("");
    getAssessment(sessionId)
      .then((data) => active && setResult(data))
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Could not load your results.");
      });
    return () => {
      active = false;
    };
  }, [sessionId, attempt]);

  if (!result) {
    return (
      <Shell>
        <div className="briefing-card result-center" role="status">
          <p>{error || "Preparing your results..."}</p>
          {error && (
            <button className="primary-button" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </button>
          )}
        </div>
      </Shell>
    );
  }

  const { score, careDecision, safetyFlags } = result;

  return (
    <Shell>
      <div className="briefing-heading">
        <span className="briefing-eyebrow">CONSULTATION COMPLETE</span>
        <h1>
          {safetyFlags.length
            ? "Safety first: review your flags"
            : score.percentage >= 70
              ? "Strong consultation"
              : "Keep practising"}
        </h1>
        <p>See what you did well and what to improve.</p>
      </div>

      <div className="result-score" style={{ ["--score" as string]: score.percentage }}>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="52" />
          <circle cx="60" cy="60" r="52" pathLength="100" />
        </svg>
        <strong>{score.percentage}%</strong>
        <small>{score.total} of {score.max}</small>
      </div>

      {IS_MOCK && (
        <p className="result-note">Sample results for development, not a real assessment.</p>
      )}

      <section className="briefing-card">
        <CardHeading
          icon={careDecision.correct ? <CheckCircle2 size={24} /> : <XCircle size={24} />}
          title="Your care decision"
          note={careDecision.correct ? "Matches the expected decision" : "Does not match the expected decision"}
        />
        <p className="briefing-description">
          You chose <b>{decisionLabels[careDecision.submitted]}</b>.
          {!careDecision.correct && (
            <> Expected: <b>{decisionLabels[careDecision.expected]}</b>.</>
          )}
        </p>
      </section>

      {safetyFlags.length > 0 && (
        <section className="briefing-card result-danger">
          <CardHeading icon={<AlertTriangle size={24} />} title="Safety flags" note="Review these first" />
          {safetyFlags.map((flag) => (
            <p key={flag.safetyItemId} className="result-row">
              <b>{flag.severity.toUpperCase()}</b> {flag.title}
            </p>
          ))}
        </section>
      )}

      <section className="briefing-card">
        <CardHeading icon={<TrendingUp size={24} />} title="Score breakdown" note="How you did in each area" />
        {result.domainScores.map((domain) => (
          <div key={domain.domainId} className="result-skill">
            <span>{domain.label}</span>
            <b>{domain.score}/{domain.maxScore}</b>
            <i><em style={{ width: `${(domain.score / domain.maxScore) * 100}%` }} /></i>
          </div>
        ))}
      </section>

      <section className="briefing-card">
        <CardHeading icon={<Target size={24} />} title="What you missed" note="Questions to ask next time" />
        {result.missedItems.map((item) => (
          <p key={item.actionId} className="result-row">
            <XCircle size={17} /> {item.label} ({item.pointsAwarded}/{item.maxPoints})
          </p>
        ))}
      </section>

      <section className="briefing-card">
        <CardHeading icon={<Lightbulb size={24} />} title="Feedback" note="Strengths and next steps" />
        {result.feedback.map((item) => (
          <p key={item.message} className="result-row">{item.message}</p>
        ))}
      </section>

      <section className="briefing-card">
        <CardHeading icon={<Lock size={24} />} title="Consequences" note="Tap each one to reveal it" />
        {result.consequences.map((item) =>
          revealed.includes(item.consequenceId) ? (
            <article key={item.consequenceId} className="result-open">
              <h3>{item.title}</h3>
              <p>{item.explanation}</p>
              <p><b>Learn:</b> {item.learningPoint}</p>
            </article>
          ) : (
            <button
              key={item.consequenceId}
              className="result-reveal"
              onClick={() => setRevealed((ids) => [...ids, item.consequenceId])}
            >
              <Lock size={18} /> Reveal consequence
            </button>
          )
        )}
      </section>

      <div className="briefing-action">
        <button className="primary-button briefing-start-button" onClick={() => navigate("/dashboard")}>
          Back to Dashboard
        </button>
      </div>
    </Shell>
  );
}