import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  ClipboardCheck,
  Home,
  ShieldAlert,
  Target,
  TrendingUp,
  XCircle,
  Plus,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import BrandMark from "../../components/BrandMark";
import { getAssessment } from "../../services/assessmentApi";
import type { AssessmentResult } from "../../services/assessmentApi";
import "../../styles/results.css";

const IS_MOCK = import.meta.env.VITE_USE_MOCK_DATA !== "false";

const decisionLabels: Record<string, string> = {
  urgent_referral: "Urgent referral",
  routine_gp_appointment: "Routine GP appointment",
  recommend_otc_analgesia: "Recommend OTC analgesia",
  reassure_self_care: "Reassure and self-care",
};
 
function FloatingDecor() {
  return (
    <div className="dashboard-decor" aria-hidden="true">
      <span className="float-plus float-plus--one"><Plus /></span>
      <span className="float-plus float-plus--two"><Plus /></span>
      <span className="float-plus float-plus--three"><Plus /></span>
      <span className="float-capsule float-capsule--one"><i /></span>
      <span className="float-capsule float-capsule--two"><i /></span>
      <span className="float-capsule float-capsule--three"><i /></span>
      <span className="float-orb float-orb--one" />
      <span className="float-orb float-orb--two" />
    </div>
  );
}
 
export default function ResultsPage() {
  const navigate = useNavigate();
  const { sessionId } = useParams<{ sessionId: string }>();
 
  const [assessment, setAssessment] = useState<AssessmentResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revealed, setRevealed] = useState<string[]>([]);
 
  useEffect(() => {
    let active = true;
 
    if (!sessionId) {
      setError("No consultation session was provided.");
      setLoading(false);
      return;
    }
 
    getAssessment(sessionId)
      .then((result) => {
        if (active) setAssessment(result);
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Could not load your assessment."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
 
    return () => {
      active = false;
    };
  }, [sessionId]);
 
  if (loading) {
    return (
      <main className="results-screen">
        <FloatingDecor />
        <div className="results-state-card" role="status">
          <span className="loading-spinner" />
          <h2>Loading your results...</h2>
          <p>Your consultation is being reviewed.</p>
        </div>
      </main>
    );
  }
 
  if (error || !assessment) {
    return (
      <main className="results-screen">
        <FloatingDecor />
        <div className="results-state-card" role="alert">
          <AlertTriangle size={34} />
          <h2>Results unavailable</h2>
          <p>{error || "We could not find an assessment for this session."}</p>
          <button className="primary-button" onClick={() => navigate("/dashboard")}>
            Return to dashboard
          </button>
          {sessionId && (
            <button
              className="results-secondary-button"
              onClick={() => {
                setError("");
                setLoading(true);
                getAssessment(sessionId)
                  .then(setAssessment)
                  .catch((reason: unknown) =>
                    setError(reason instanceof Error ? reason.message : "Could not load results.")
                  )
                  .finally(() => setLoading(false));
              }}
            >
              Try again
            </button>
          )}
        </div>
      </main>
    );
  }
 
  const percentage = Math.max(0, Math.min(100, assessment.score.percentage));
 
  return (
    <main className="results-screen">
      <FloatingDecor />
 
      <header className="dashboard-nav page-enter">
        <button
          className="dashboard-brand-button"
          onClick={() => navigate("/dashboard")}
          aria-label="Go to dashboard"
        >
          <BrandMark compact />
        </button>
        <div className="dashboard-nav-divider" />
        <button className="dashboard-nav-link" onClick={() => navigate("/dashboard")}>
          <Home size={21} fill="currentColor" />
          <span>Dashboard</span>
        </button>
        <span className="results-nav-label">ASSESSMENT RESULTS</span>
      </header>
 
      <section className="results-content page-enter">
        <div className="results-heading">
          <span className="results-eyebrow">CONSULTATION COMPLETED</span>
          <h1>Your Assessment Results</h1>
          <p>
            Review your performance, understand what went well, and identify
            what to improve in your next patient consultation.
          </p>
        </div>
 
        {IS_MOCK && (
          <p className="results-sample-note">
            Sample results for development. The score and feedback are not
            a real assessment of your consultation.
          </p>
        )}

        <section className="results-score-card">
          <div className="results-score-info">
            <span className="results-section-label">OVERALL PERFORMANCE</span>
            <h2>
              {assessment.safetyFlags.length
                ? "Safety first: review your flags"
                : percentage >= 70
                  ? "Good effort!"
                  : "Keep building your skills"}
            </h2>
            <p>
              Your score reflects the assessment of your consultation,
              information gathering, safety screening and care decision.
            </p>
            <div className="results-completion">
              <CheckCircle2 size={18} />
              Assessment completed
            </div>
          </div>
 
          <div
            className="results-score-circle"
            style={{
              background: `conic-gradient(#0755bd ${percentage * 3.6}deg, #e3edfa 0deg)`,
            }}
            aria-label={`Score ${percentage} percent`}
          >
            <div className="results-score-inner">
              <strong>{percentage}%</strong>
              <span>YOUR SCORE</span>
            </div>
          </div>
 
          <div className="results-score-total">
            <strong>{assessment.score.total}/{assessment.score.max}</strong>
            <span>Total points</span>
          </div>
        </section>
 
        <section className="results-section">
          <div className="results-section-heading">
            <span className="results-heading-icon"><Target size={24} /></span>
            <div>
              <h2>Performance breakdown</h2>
              <p>See how you performed across the assessment domains.</p>
            </div>
          </div>
 
          <div className="results-domain-list">
            {assessment.domainScores.map((domain) => {
              const domainPercentage =
                domain.maxScore > 0 ? (domain.score / domain.maxScore) * 100 : 0;
              return (
                <div className="results-domain" key={domain.domainId}>
                  <div className="results-domain-top">
                    <strong>{domain.label}</strong>
                    <span>{domain.score}/{domain.maxScore}</span>
                  </div>
                  <div className="results-progress-track">
                    <div
                      className="results-progress-fill"
                      style={{ width: `${Math.max(0, Math.min(100, domainPercentage))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
 
        <section className="results-section">
          <div className="results-section-heading">
            <span className="results-heading-icon"><ClipboardCheck size={24} /></span>
            <div>
              <h2>Your care decision</h2>
              <p>Compare your submitted decision with the expected decision.</p>
            </div>
          </div>
 
          <div className="results-decision-card">
            <div>
              <span>YOUR SUBMITTED DECISION</span>
              <strong>{decisionLabels[assessment.careDecision.submitted]}</strong>
            </div>
            <div>
              <span>EXPECTED DECISION</span>
              <strong>{decisionLabels[assessment.careDecision.expected]}</strong>
            </div>
            <div className="results-decision-status">
              {assessment.careDecision.correct ? (
                <><CheckCircle2 size={18} /> Decision matches the expected outcome</>
              ) : (
                <><XCircle size={18} /> Your decision differed from the expected outcome</>
              )}
            </div>
          </div>
        </section>
 
        <section className="results-section">
          <div className="results-section-heading">
            <span className="results-heading-icon"><TrendingUp size={24} /></span>
            <div>
              <h2>Feedback on your consultation</h2>
              <p>Use this feedback to strengthen your next consultation.</p>
            </div>
          </div>
 
          <div className="results-feedback-grid">
            <div className="results-feedback-card results-feedback-strength">
              <h3><CheckCircle2 size={19} /> What you did well</h3>
              {assessment.feedback.filter((item) => item.type === "strength").length ? (
                assessment.feedback.filter((item) => item.type === "strength").map((item, index) => (
                  <div className="results-feedback-item" key={`strength-${index}`}>
                    <CheckCircle2 size={17} /><p>{item.message}</p>
                  </div>
                ))
              ) : <p>No specific strengths were returned.</p>}
            </div>
 
            <div className="results-feedback-card results-feedback-improve">
              <h3><BookOpen size={19} /> Areas to improve</h3>
              {assessment.feedback.filter((item) => item.type === "improvement").length ? (
                assessment.feedback.filter((item) => item.type === "improvement").map((item, index) => (
                  <div className="results-feedback-item" key={`improvement-${index}`}>
                    <AlertTriangle size={17} /><p>{item.message}</p>
                  </div>
                ))
              ) : <p>No specific improvement points were returned.</p>}
            </div>
            {assessment.feedback.some((item) => item.type === "general") && (
            <div className="results-feedback-card results-feedback-general">
              <h3><BookOpen size={19} /> General advice</h3>
              {assessment.feedback
                .filter((item) => item.type === "general")
                .map((item) => <p key={item.message}>{item.message}</p>)}
            </div>
          )}
        </div>
        </section>
 
        <section className="results-section">
          <div className="results-section-heading">
            <span className="results-heading-icon"><BookOpen size={24} /></span>
            <div>
              <h2>Missed assessment items</h2>
              <p>These are important actions that were not identified in your consultation.</p>
            </div>
          </div>
 
          {assessment.missedItems.length ? (
            <div className="results-missed-list">
              {assessment.missedItems.map((item) => (
                <div className="results-missed-item" key={item.actionId}>
                  <AlertTriangle size={20} />
                  <div>
                    <strong>{item.label}</strong>
                    <p>
                      {item.pointsAwarded} of {item.maxPoints} points awarded.
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="results-empty-card">
              <CheckCircle2 size={19} /> No missed assessment items were recorded.
            </div>
          )}
        </section>
 
        <section className="results-section">
          <div className="results-section-heading">
            <span className="results-heading-icon"><ShieldAlert size={24} /></span>
            <div>
              <h2>Patient safety flags</h2>
              <p>Review safety concerns identified by the assessment engine.</p>
            </div>
          </div>
 
          {assessment.safetyFlags.length ? (
            <div className="results-safety-list">
              {assessment.safetyFlags.map((flag) => (
                <div className="results-safety-item" key={flag.safetyItemId}>
                  <ShieldAlert size={21} />
                  <div>
                    <div className="results-safety-title">
                      <strong>{flag.title}</strong>
                      <span className={`safety-severity safety-severity--${flag.severity}`}>
                        {flag.severity}
                      </span>
                    </div>
                    <p>
                      Related consequence:{" "}
                      {assessment.consequences.find(
                        (item) => item.consequenceId === flag.consequenceId
                      )?.title ?? "See the section below."}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="results-empty-card">
              <CheckCircle2 size={19} /> No critical safety flags were recorded.
            </div>
          )}
        </section>
 
        <section className="results-section results-consequences-section">
          <div className="results-section-heading">
            <span className="results-heading-icon"><ShieldAlert size={24} /></span>
            <div>
              <h2>Understanding the consequences</h2>
              <p>Why missed information or an unsafe decision can matter to the patient.</p>
            </div>
          </div>
 
          <div className="results-consequence-intro">
            The explanations below are educational scenario feedback. They describe
            why the identified issue matters; they are not a prediction that harm
            actually occurred to a real patient.
          </div>
 
          {assessment.consequences.length ? (
            <div className="results-consequence-list">
              {assessment.consequences.map((item, index) => (
                <article className="results-consequence-card" key={item.consequenceId}>
                  <span className="results-consequence-number">
                    CONSEQUENCE {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3>{item.title}</h3>
                  {revealed.includes(item.consequenceId) ? (
                    <>
                      <p>{item.explanation}</p>
                      <div className="results-learning-point">
                        <BookOpen size={19} />
                        <div>
                          <strong>Learning point</strong>
                          <p>{item.learningPoint}</p>
                        </div>
                      </div>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="results-secondary-button"
                      onClick={() =>
                        setRevealed((ids) => [...ids, item.consequenceId])
                      }
                    >
                      Reveal consequence
                    </button>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="results-empty-card">
              <CheckCircle2 size={19} /> No consequence explanations were returned for this assessment.
            </div>
          )}
        </section>
 
        <div className="results-final-action">
          <div>
            <h2>Ready for another scenario?</h2>
            <p>Keep practising and build confidence in patient consultations.</p>
          </div>
          <button
            className="primary-button results-dashboard-button"
            onClick={() => navigate("/dashboard")}
          >
            Return to Dashboard <ArrowRight size={20} />
          </button>
        </div>
      </section>
 
      <footer className="consultation-footer">
        PHARMEDU <span>•</span> PRACTISE WITH PURPOSE
      </footer>
    </main>
  );
}