
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Send,
  UserRound,
  Bot,
  ShieldCheck,
  Clock3,
  Plus,
  CheckCircle2,
} from "lucide-react";
import {
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import BrandMark from "../../components/BrandMark";
import {
  getSession,
  sendMessage,
  type ChatMessage,
  type SessionDetails,
} from "../../services/consultationApi";
import { getScenarios } from "../../services/scenariosApi";

type ConsultationNavigationState = {
  scenarioTitle?: string;
  openingMessage?: ChatMessage;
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
export default function ConsultationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { sessionId } = useParams();

  const navigationState =
    location.state as ConsultationNavigationState | null;

  const [messages, setMessages] = useState<ChatMessage[]>(
    navigationState?.openingMessage
      ? [navigationState.openingMessage]
      : []
  );

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);

    const [showEndConfirmation, setShowEndConfirmation] =
    useState(false);
  const [scenarioTitle, setScenarioTitle] = useState(
    navigationState?.scenarioTitle || "Patient Consultation"
  );
  const [status, setStatus] =
    useState<SessionDetails["status"] | null>(null);

  const isActive = status === "active";
  const isSubmitted =
    status === "submitted" || status === "completed";

  // Reload the saved conversation whenever this page opens
  useEffect(() => {
    if (!sessionId) return;

    let active = true;

    getSession(sessionId)
      .then(async (session) => {
        if (!active) return;

        setMessages(session.messages);
        setStatus(session.status);

        const scenarios = await getScenarios().catch(() => []);
        const scenario = scenarios.find(
          (item) => item.scenarioId === session.scenarioId
        );

        if (active && scenario) setScenarioTitle(scenario.title);
      })
      .catch((err: unknown) => {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Could not load this consultation."
        );
      });

    return () => {
      active = false;
    };
  }, [sessionId]);


  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, sending]);

  async function handleSendMessage() {
        const trimmedMessage = input.trim();

    if (!trimmedMessage || sending || !sessionId || !isActive) return;

    setSending(true);
    setError("");
    setInput("");

    try {
      const response = await sendMessage(sessionId, {
        message: trimmedMessage,
      });

      setMessages((previous) => [
        ...previous,
        response.learnerMessage,
        response.patientReply,
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Message could not be sent. Please try again."
      );
      setInput(trimmedMessage);
    } finally {
      setSending(false);
    }
  }

  if (!sessionId) {
    return (
      <main className="consultation-screen">
        <div className="consultation-error">
          <h2>Consultation unavailable</h2>
          <p>No valid session was provided.</p>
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
    <main className="consultation-screen">
      <FloatingDecor />
      <header className="consultation-nav">
        <button
          className="consultation-brand"
          onClick={() => navigate("/dashboard")}
          aria-label="Go to dashboard"
        >
          <BrandMark compact />
        </button>

        <div className="consultation-nav-divider" />

        <button
          className="consultation-back"
          onClick={() => navigate("/dashboard")}
        >
          <ArrowLeft size={18} />
          Dashboard
        </button>

        <span className="consultation-nav-label">
          PATIENT CONSULTATION
        </span>
      </header>

      <section className="consultation-layout">
        <div className="consultation-heading">
          <span className="consultation-eyebrow">
            LIVE SIMULATION
          </span>

          <h1>{scenarioTitle}</h1>

          <p>
            Speak with your patient and gather the information
            needed to make an appropriate care decision.
          </p>
        </div>

        <div className="consultation-workspace">
          <section className="chat-panel">
            <div className="chat-header">
              <div className="chat-patient-avatar">
                <UserRound size={25} />
              </div>



              <div className="chat-patient-info">
                <h2>Patient</h2>
                <span>
                  <i className="online-indicator" />
                  {isSubmitted
                    ? "Consultation submitted"
                    : "Consultation in progress"}
                </span>
              </div>
              <span className="chat-status">
                <Clock3 size={15} />
                {isSubmitted ? "Closed" : "Active"}
              </span>
            </div>
            <div
              className="chat-messages"
              aria-live="polite"
              aria-label="Consultation conversation"
            >
              <div className="chat-date-divider">
                Consultation started
              </div>

              {messages.map((message) => (
                <div
                  key={message.messageId}
                  className={`chat-message ${message.role === "learner"
                    ? "chat-message--learner"
                    : "chat-message--patient"
                    }`}
                >
                  {message.role === "patient" && (
                    <span className="message-avatar">
                      <Bot size={18} />
                    </span>
                  )}

                  <div className="message-content">
                    <span className="message-sender">
                      {message.role === "learner"
                        ? "You · Pharmacist"
                        : "Patient"}
                    </span>

                    <p>{message.content}</p>
                  </div>
                </div>
              ))}

              {sending && (
                <div className="patient-typing">
                  Patient is responding
                  <span className="typing-dots">...</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {error && (
              <p className="consultation-error-message" role="alert">
                {error}
              </p>
            )}

            <form
              className="chat-composer"
              onSubmit={(event) => {
                event.preventDefault();
                void handleSendMessage();
              }}
            >
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={
                  isSubmitted
                    ? "This consultation has been submitted."
                    : "Type your question to the patient..."
                }
                disabled={sending || !isActive}
                aria-label="Your message"
              />

              <button
                type="submit"
                disabled={!input.trim() || sending || !isActive}
                aria-label="Send message"
              >
                <Send size={19} />
              </button>
            </form>

            <p className="chat-helper-text">
              Ask one question at a time. Your conversation
              will be used for the assessment.
            </p>
            <div className="end-consultation-area">
              <button
                className="end-consultation-button"
                onClick={() =>
                  isSubmitted
                    ? navigate(`/consultation/${sessionId}/assessing`)
                    : setShowEndConfirmation(true)
                }
                disabled={sending || (!isActive && !isSubmitted)}
              >
                <CheckCircle2 size={19} />
                {isSubmitted ? "Continue to Assessment" : "End Consultation"}
              </button>
            </div>
          </section>


          <aside className="consultation-side-panel">
            <div className="consultation-guide-icon">
              <ShieldCheck size={25} />
            </div>

            <h3>Consultation guide</h3>

            <p>
              Remember to gather relevant information
              before making your recommendation.
            </p>

            <div className="consultation-guide-item">
              <span>01</span>
              <p>Understand the patient's symptoms.</p>
            </div>

            <div className="consultation-guide-item">
              <span>02</span>
              <p>Explore medication and allergy history.</p>
            </div>

            <div className="consultation-guide-item">
              <span>03</span>
              <p>Check for important safety concerns.</p>
            </div>

            <div className="consultation-guide-note">
              <ShieldCheck size={17} />
              <span>
                Take your time. Ask clear and relevant questions.
              </span>
            </div>
          </aside>
        </div>

      </section>


      {showEndConfirmation && (
        <div className="end-consultation-overlay">
          <div
            className="end-consultation-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="end-consultation-title"
          >
            <div className="end-consultation-icon">
              <CheckCircle2 size={30} />
            </div>

            <h2 id="end-consultation-title">
              End consultation?
            </h2>

            <p>
              Are you sure you want to finish speaking
              with this patient and proceed to your
              care recommendation?
            </p>

            <div className="end-consultation-actions">
              <button
                className="cancel-consultation-button"
                onClick={() => setShowEndConfirmation(false)}
              >
                Continue Consultation
              </button>

              <button
                className="confirm-consultation-button"
                onClick={() =>
                  navigate(`/recommendation/${sessionId}`)
                }
              >
                Yes, End Consultation
              </button>
            </div>
          </div>
        </div>
      )}
      <footer className="consultation-footer">
        PHARMEDU <span>•</span> PRACTISE WITH PURPOSE
      </footer>
    </main>
  );
}
