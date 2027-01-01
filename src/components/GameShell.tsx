import type { ReactNode } from "react";
import { ArrowLeft, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import BrandMark from "./BrandMark";
import "../styles/game.css";

function FloatingDecor() {
  return (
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
  );
}

/** Shared background and top bar for the briefing and results pages. */
export default function GameShell({
  screen,
  label,
  children,
}: {
  screen: string;
  label: string;
  children: ReactNode;
}) {
  const navigate = useNavigate();

  return (
    <main className={`${screen} gm-screen`}>
      <FloatingDecor />
      <header className="gm-nav">
        <button onClick={() => navigate("/dashboard")} aria-label="Go to dashboard">
          <BrandMark compact />
        </button>
        <span>{label}</span>
        <button className="gm-back" onClick={() => navigate("/dashboard")}>
          <ArrowLeft size={18} /> Dashboard
        </button>
      </header>
      <section className="gm-content">{children}</section>
    </main>
  );
}