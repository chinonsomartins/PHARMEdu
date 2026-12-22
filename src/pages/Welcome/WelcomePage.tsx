import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import BrandMark from "../../components/BrandMark";

export default function WelcomePage() {
  const navigate = useNavigate();

  return (
    <main className="welcome-screen">
      <div className="ambient-cross ambient-cross--left"><span /></div>
      <div className="ambient-cross ambient-cross--right"><span /></div>
      <div className="ambient-cross ambient-cross--small"><span /></div>
      <div className="ambient-dot ambient-dot--one" />
      <div className="ambient-dot ambient-dot--two" />

      <section className="welcome-content page-enter">
        <BrandMark />
        <p className="welcome-tagline">Practice pharmacy consultations.</p>

        <div className="welcome-actions">
          <button
            className="primary-button welcome-button"
            onClick={() => navigate("/login")}
          >
            <span>Get Started</span>
            <ArrowRight
              className="button-arrow"
              size={24}
              strokeWidth={3}
            />
          </button>
        </div>
        <p className="welcome-footnote">A safe space to practise. A better way to prepare.</p>
      </section>
    </main>
  );
}