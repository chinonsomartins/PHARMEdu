
import { useEffect, useState } from "react";
import {
    ArrowLeft,
    ArrowRight,
    BookOpen,
    Clock3,
    ClipboardList,
    ShieldCheck,
    UserRound,
    Plus,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import BrandMark from "../../components/BrandMark";
import { getScenarios } from "../../services/scenariosApi";
import type { ScenarioSummary } from "../../data/scenarios";
import { startSession } from "../../services/consultationApi";

const learningObjectives = [
    "Gather information about the headache, including its onset, duration and severity.",
    "Explore associated symptoms and how the condition has progressed.",
    "Establish the patient's medication and allergy history.",
    "Screen for important safety concerns.",
    "Make and justify an appropriate care decision.",
];


function FloatingDecor() {
  return <div className="dashboard-decor" aria-hidden="true">
    <span className="float-plus float-plus--one"><Plus/></span><span className="float-plus float-plus--two"><Plus/></span><span className="float-plus float-plus--three"><Plus/></span>
    <span className="float-capsule float-capsule--one"><i/></span><span className="float-capsule float-capsule--two"><i/></span><span className="float-capsule float-capsule--three"><i/></span>
    <span className="float-orb float-orb--one"/><span className="float-orb float-orb--two"/>
  </div>;
}
export default function ScenarioBriefingPage() {
    const navigate = useNavigate();
    const { scenarioId } = useParams();

    const [scenario, setScenario] = useState<ScenarioSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [starting, setStarting] = useState(false);
    const [startError, setStartError] = useState("");

    useEffect(() => {
        let active = true;

        getScenarios()
            .then((items) => {
                if (!active) return;

                const selected = items.find(
                    (item) => item.scenarioId === scenarioId
                );

                if (!selected || !selected.available) {
                    setError("This scenario is unavailable.");
                    return;
                }

                setScenario(selected);
            })
            .catch(() => {
                if (active) {
                    setError("Could not load the scenario. Please try again.");
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [scenarioId]);

    async function handleStartConsultation() {
  if (!scenario || starting) return;

  try {
    setStarting(true);
    setStartError("");

    const session = await startSession({
      scenarioId: scenario.scenarioId,
    });

    navigate(`/consultation/${session.sessionId}`, {
      state: {
  scenarioTitle: scenario.title,
  openingMessage: session.openingMessage,
},
    });
  } catch (err) {
    setStartError(
      err instanceof Error
        ? err.message
        : "Could not start consultation. Please try again."
    );
  } finally {
    setStarting(false);
  }
}

    if (loading) {
        return (
            <main className="briefing-screen">
                <div className="briefing-state-card">
                    Loading scenario briefing...
                </div>
            </main>
        );
    }

    if (error || !scenario) {
        return (
            <main className="briefing-screen">
                <div className="briefing-state-card">
                    <h2>Scenario unavailable</h2>
                    <p>{error || "Please return to the dashboard."}</p>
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
        <main className="briefing-screen">
         <FloatingDecor />
            {/* Navigation */}
            <header className="dashboard-nav page-enter">

                <button
                    className="dashboard-brand-button"
                    onClick={() => navigate("/dashboard")}
                    aria-label="Go to dashboard"
                >
                    <BrandMark compact />
                </button>

                <div className="dashboard-nav-divider" />

                <button
                    className="dashboard-nav-link briefing-nav-link"
                    onClick={() => navigate("/dashboard")}
                >
                    <ArrowLeft size={19} />
                    <span>Dashboard</span>
                </button>

                <span className="briefing-nav-label">
                    SCENARIO BRIEFING
                </span>

            </header>

            {/* Main content */}
            <section className="briefing-content page-enter">

                <div className="briefing-heading">
                    <span className="briefing-eyebrow">
                        YOUR NEXT CHALLENGE
                    </span>

                    <h1>{scenario.title}</h1>

                    <p>
                        Get familiar with the patient and your task
                        before beginning the consultation.
                    </p>
                </div>

                {/* Scenario information */}
                <div className="briefing-meta">

                    <div>
                        <Clock3 size={19} />
                        <span>
                            {scenario.estimatedMinutes} minutes
                        </span>
                    </div>

                    <div>
                        <ShieldCheck size={19} />
                        <span>
                            Difficulty Level {scenario.difficulty}
                        </span>
                    </div>

                    <div>
                        <BookOpen size={19} />
                        <span>
                            {scenario.category.replace(/_/g, " ")}
                        </span>
                    </div>

                </div>

                {/* Patient introduction */}
                <section className="briefing-card">

                    <div className="briefing-card-heading">
                        <span className="briefing-icon">
                            <UserRound size={24} />
                        </span>

                        <div>
                            <h2>Meet your patient</h2>
                            <p>Patient introduction</p>
                        </div>
                    </div>

                    <p className="briefing-description">
                        An adult woman visits a community pharmacy
                        seeking help with a headache that started
                        earlier today.
                    </p>

                </section>

                {/* Learner task */}
                <section className="briefing-card">

                    <div className="briefing-card-heading">
                        <span className="briefing-icon">
                            <ClipboardList size={24} />
                        </span>

                        <div>
                            <h2>Your task</h2>
                            <p>What you are expected to do</p>
                        </div>
                    </div>

                    <p className="briefing-description">
                        You are the pharmacist attending to this patient.
                        Conduct a consultation, gather relevant
                        information, identify potential safety concerns
                        and make an appropriate care decision.
                    </p>

                </section>

                {/* Learning objectives */}
                <section className="briefing-card objectives-card">

                    <div className="briefing-card-heading">
                        <span className="briefing-icon">
                            <BookOpen size={24} />
                        </span>

                        <div>
                            <h2>Learning objectives</h2>
                            <p>What you will practise</p>
                        </div>
                    </div>

                    <ul className="briefing-objectives">
                        {learningObjectives.map((objective, index) => (
                            <li key={index}>
                                <span className="objective-number">
                                    {index + 1}
                                </span>
                                <span>{objective}</span>
                            </li>
                        ))}
                    </ul>

                </section>

                {/* Start consultation */}
                <div className="briefing-action">

                    <p>
                        Ready to begin your patient consultation?
                    </p>

                    <button
  className="primary-button briefing-start-button"
  onClick={handleStartConsultation}
  disabled={starting}
>
  {starting ? "Starting..." : "Start Consultation"}
  {!starting && <ArrowRight size={21} />}
</button>

{startError && (
  <p role="alert" className="briefing-error">
    {startError}
  </p>
)}

                </div>

            </section>

            <footer className="briefing-footer">
                PHARMEDU <span>•</span> PRACTISE WITH PURPOSE
            </footer>

        </main>
    );
}
