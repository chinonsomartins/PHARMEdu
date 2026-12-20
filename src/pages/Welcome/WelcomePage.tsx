import { ArrowRight, UserRound, UsersRound } from "lucide-react";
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
          <button className="primary-button welcome-button" onClick={() => navigate("/login")}>
            <UserRound size={27} strokeWidth={2.8} />
            <span>Sign In</span>
            <ArrowRight className="button-arrow" size={27} strokeWidth={3} />
          </button>

          <button className="secondary-button welcome-button" onClick={() => navigate("/dashboard")}>
            <UsersRound size={29} strokeWidth={2.7} />
            <span>Continue as Guest</span>
            <ArrowRight className="button-arrow" size={26} strokeWidth={2.8} />
          </button>
        </div>
        <p className="welcome-footnote">A safe space to practise. A better way to prepare.</p>
      </section>
    </main>
  );
}