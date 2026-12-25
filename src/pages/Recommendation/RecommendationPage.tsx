
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ClipboardList } from "lucide-react";
import BrandMark from "../../components/BrandMark";

export default function RecommendationPage() {
  const navigate = useNavigate();
  const { sessionId } = useParams();

  return (
    <main className="consultation-screen">
      <header className="consultation-nav">
        <button
          className="consultation-brand"
          onClick={() => navigate("/dashboard")}
        >
          <BrandMark compact />
        </button>

        <div className="consultation-nav-divider" />

        <button
          className="consultation-back"
          onClick={() => navigate(`/consultation/${sessionId}`)}
        >
          <ArrowLeft size={18} />
          Consultation
        </button>

        <span className="consultation-nav-label">
          RECOMMENDATION
        </span>
      </header>

      <section className="consultation-layout">
        <div className="consultation-error">
          <ClipboardList size={42} />
          <h1>Patient Care Recommendation</h1>
          <p>
            You have completed the consultation.
            The next stage will allow you to submit
            your recommended treatment and patient advice.
          </p>
          <p>Session ID: {sessionId}</p>
          <button
            className="primary-button"
            onClick={() => navigate(`/consultation/${sessionId}`)}
          >
            Return to consultation
          </button>
        </div>
      </section>
    </main>
  );
}
