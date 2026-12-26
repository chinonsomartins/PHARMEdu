
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import BrandMark from "../../components/BrandMark";
import { runAssessment } from "../../services/assessmentApi";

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

export default function AssessmentLoadingPage() {
  const navigate = useNavigate();
  const { sessionId } = useParams();

  // Page states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);
  const [assessmentId, setAssessmentId] = useState("");

  // Prevent duplicate assessment requests
  const assessmentRequestRef =
    useRef<{
      sessionId: string;
      promise: ReturnType<typeof runAssessment>;
    } | null>(null);

  // Start assessment when the page opens
  useEffect(() => {
    if (!sessionId) {
      setLoading(false);
      return;
    }

    let active = true;

    if (assessmentRequestRef.current?.sessionId !== sessionId) {
      assessmentRequestRef.current = {
        sessionId,
        promise: runAssessment(sessionId),
      };
    }

    assessmentRequestRef.current.promise
      .then((result) => {
        if (!active) return;

        setAssessmentId(result.assessmentId);
        setCompleted(true);
      })
      .catch((err: unknown) => {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Assessment could not be completed."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [sessionId]);

  // Missing session
  if (!sessionId) {
    return (
      <main className="assessment-screen">
        <FloatingDecor />

        <div className="assessment-state-card">
          <h2>Assessment unavailable</h2>
          <p>No valid consultation session was provided.</p>

          <button
            className="primary-button"
            onClick={() => navigate("/dashboard")}
          >
            Return to dashboard
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="assessment-screen">

      <FloatingDecor />

      {/* Navigation */}
      <header className="assessment-nav">

        <button
          className="assessment-brand"
          onClick={() => navigate("/dashboard")}
          aria-label="Go to dashboard"
        >
          <BrandMark compact />
        </button>

        <div className="assessment-nav-divider" />

        <button
          className="assessment-back"
          onClick={() => navigate(`/consultation/${sessionId}`)}
          disabled={completed}
        >
          <ArrowLeft size={19} />
          Consultation
        </button>

        <span className="assessment-nav-label">
          PERFORMANCE ASSESSMENT
        </span>

      </header>

      {/* Assessment content */}
      <section className="assessment-content">

        <div className="assessment-card">

          <div className="assessment-main-icon">
            {completed ? (
              <CheckCircle2 size={42} />
            ) : (
              <ClipboardCheck size={42} />
            )}
          </div>

          {loading && (
            <>
              <span className="assessment-eyebrow">
                EVALUATING YOUR PERFORMANCE
              </span>

              <h1>Assessing your consultation</h1>

              <p className="assessment-description">
                Your consultation and final care recommendation
                are being reviewed. Please wait while we
                evaluate your performance.
              </p>

              <div className="assessment-loader">
                <span />
              </div>

              <div className="assessment-checklist">

                <div>
                  <ShieldCheck size={19} />
                  Reviewing information gathered
                </div>

                <div>
                  <ShieldCheck size={19} />
                  Evaluating clinical decisions
                </div>

                <div>
                  <ShieldCheck size={19} />
                  Checking patient safety considerations
                </div>

                <div>
                  <ClipboardCheck size={19} />
                  Preparing assessment feedback
                </div>

              </div>

              <p className="assessment-wait-note">
                Please do not close this page while
                your assessment is being processed.
              </p>
            </>
          )}

          {completed && (
            <>
              <span className="assessment-eyebrow">
                EVALUATION COMPLETE
              </span>

              <h1>Your assessment is ready!</h1>

              <p className="assessment-description">
                Your consultation has been evaluated.
                Your performance feedback is ready for review.
              </p>

              <button
                className="primary-button assessment-results-button"
                onClick={() =>
                  navigate(`/results/${sessionId}`, {
                    state: { assessmentId },
                  })
                }
              >
                View assessment results
              </button>
            </>
          )}

          {error && (
            <>
              <span className="assessment-eyebrow">
                ASSESSMENT INTERRUPTED
              </span>

              <h1>We couldn't complete your assessment</h1>

              <p className="assessment-description">
                {error}
              </p>

              <button
                className="primary-button assessment-results-button"
                onClick={() => window.location.reload()}
              >
                Try again
              </button>
            </>
          )}

        </div>

      </section>

      <footer className="assessment-footer">
        PHARMEDU <span>•</span> PRACTISE WITH PURPOSE
      </footer>

    </main>
  );
}
