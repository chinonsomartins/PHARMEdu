
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ClipboardList,
  CheckCircle2,
  Plus,
  Send,
  Mic,
  MicOff,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import BrandMark from "../../components/BrandMark";
import {
  submitRecommendation,
    type CareDecision,
} from "../../services/recommendationApi";
import { getSession } from "../../services/consultationApi";


type SpeechAlternative = {
  transcript: string;
};

type SpeechResult = {
  [index: number]: SpeechAlternative;
};

type SpeechEvent = {
  resultIndex: number;
  results: ArrayLike<SpeechResult>;
};

type SpeechErrorEvent = {
  error: string;
};

type SpeechRecognitionInstance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: SpeechErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

type SpeechWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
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

const careDecisions: {
  value: CareDecision;
  label: string;
  description: string;
}[] = [
    {
      value: "urgent_referral",
      label: "Urgent referral",
      description: "The patient requires urgent medical assessment.",
    },
    {
      value: "routine_gp_appointment",
      label: "Routine GP appointment",
      description: "The patient should arrange a routine medical review.",
    },
    {
      value: "recommend_otc_analgesia",
      label: "Recommend OTC analgesia",
      description: "An appropriate over-the-counter analgesic may be recommended.",
    },
    {
      value: "reassure_self_care",
      label: "Reassure and self-care",
      description: "Provide reassurance and suitable self-care advice.",
    },
  ];

export default function RecommendationPage() {
  const navigate = useNavigate();
  const { sessionId } = useParams();

  const [decision, setDecision] = useState<CareDecision | "">("");
  const [reasoning, setReasoning] = useState("");
  const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [checking, setChecking] = useState(true);
  const [listening, setListening] = useState(false);
  const speechRecognitionRef =
    useRef<SpeechRecognitionInstance | null>(null);


  function handleVoiceInput() {
    const speechWindow = window as SpeechWindow;

    const SpeechRecognitionAPI =
      speechWindow.SpeechRecognition ||
      speechWindow.webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      setError("Voice typing is not supported in this browser.");
      return;
    }

    if (listening) {
      speechRecognitionRef.current?.stop();
      setListening(false);
      return;
    }

    setError("");

    const recognition = new SpeechRecognitionAPI();

    recognition.lang = "en-NG";
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      let transcript = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        transcript += event.results[i][0].transcript + " ";
      }

      if (transcript.trim()) {
        setReasoning((previous) =>
          previous.trim()
            ? `${previous.trim()} ${transcript.trim()}`
            : transcript.trim()
        );
      }
    };

        recognition.onerror = (event) => {
      setListening(false);
      const messages: Record<string, string> = {
        "not-allowed": "Microphone access is blocked. Allow it in your browser, or type your response.",
        "no-speech": "No speech was heard. Try again, or type your response.",
        "audio-capture": "No microphone was found. You can type your response.",
        network: "Voice typing needs an internet connection. You can type your response.",
      };
      setError(messages[event.error] ?? "Voice typing stopped. You can type your response.");
    };

    recognition.onend = () => {
      setListening(false);
    };

    speechRecognitionRef.current = recognition;

    try {
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      setError("Could not start voice recognition.");
    }
  }

  useEffect(() => {
    return () => {
      speechRecognitionRef.current?.stop();
    };
  }, []);


  // Stop a submitted consultation from being submitted again
  useEffect(() => {
    if (!sessionId) return;

    let active = true;

    getSession(sessionId)
      .then((session) => {
        if (!active) return;

        setSubmitted(
          session.status === "submitted" ||
          session.status === "completed"
        );
      })
      .catch((err: unknown) => {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Could not load this consultation."
        );
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, [sessionId]);


  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!sessionId || !decision || !reasoning.trim() || submitting || checking || submitted) {
      return;
    }

    speechRecognitionRef.current?.stop();
    setSubmitting(true);
    setError("");
    try {
      await submitRecommendation(sessionId, {
        decision,
        reasoning: reasoning.trim(),
      });

navigate(`/consultation/${sessionId}/assessing`, {
        replace: true,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Your recommendation could not be submitted. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!sessionId) {
    return (
      <main className="recommendation-screen">
        <FloatingDecor />
        <div className="recommendation-state">
          <h2>Recommendation unavailable</h2>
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
    <main className="recommendation-screen">
      <FloatingDecor />

      <header className="recommendation-nav">
        <button
          className="recommendation-brand"
          onClick={() => navigate("/dashboard")}
          aria-label="Go to dashboard"
        >
          <BrandMark compact />
        </button>

        <div className="recommendation-nav-divider" />

        <button
          className="recommendation-back"
          onClick={() => navigate(`/consultation/${sessionId}`)}
          disabled={submitted}
        >
          <ArrowLeft size={19} />
          Consultation
        </button>

        <span className="recommendation-nav-label">
          CARE RECOMMENDATION
        </span>
      </header>

      <section className="recommendation-content">
        <div className="recommendation-heading">
          <span className="recommendation-eyebrow">
            FINAL DECISION
          </span>

          <h1>What is your care recommendation?</h1>

          <p>
            Based on your conversation with the patient,
            decide on the most appropriate course of action
            and explain your reasoning.
          </p>
        </div>

        {submitted ? (
          <section className="recommendation-success" role="status">
            <span className="recommendation-success-icon">
              <CheckCircle2 size={35} />
            </span>

            <h2>Recommendation submitted!</h2>

            <p>
              Your care decision and reasoning have been
              submitted successfully.
            </p>

            <button
              type="button"
              className="primary-button"
              onClick={() =>
                navigate(`/consultation/${sessionId}/assessing`)
              }
            >
              Continue to assessment
            </button>
          </section>
        ) : (
          <form
            className="recommendation-form"
            onSubmit={handleSubmit}
          >
            <section className="recommendation-card">
              <div className="recommendation-card-heading">
                <span className="recommendation-icon">
                  <ClipboardList size={23} />
                </span>

                <div>
                  <h2>Your care decision</h2>
                  <p>Select the most appropriate option.</p>
                </div>
              </div>

              <div className="care-decision-options">
                {careDecisions.map((item) => (
                  <label
                    key={item.value}
                    className={`care-decision-option ${decision === item.value
                      ? "care-decision-option--selected"
                      : ""
                      }`}
                  >
                    <input
                      type="radio"
                      name="careDecision"
                      value={item.value}
                      checked={decision === item.value}
                      onChange={() => setDecision(item.value)}
                    />

                    <span className="care-decision-radio" />

                    <span className="care-decision-copy">
                      <strong>{item.label}</strong>
                      <small>{item.description}</small>
                    </span>
                  </label>
                ))}
              </div>
            </section>

            <section className="recommendation-card">
              <div className="recommendation-card-heading">
                <span className="recommendation-icon">
                  <ClipboardList size={23} />
                </span>

                <div>
                  <h2>Reason for your decision</h2>
                  <p>
                    Explain the clinical reasoning behind your choice.
                  </p>
                </div>
              </div>

              <textarea
                className="recommendation-reasoning"
                value={reasoning}
                onChange={(event) => setReasoning(event.target.value)}
                placeholder="Explain why you selected this care decision. Consider the patient's symptoms, medical history and any safety concerns you identified..."
                rows={6}
                required

              />

              <div className="recommendation-input-tools">
                <span className="voice-helper">
                  {listening
                    ? "Listening... Speak clearly."
                    : "Type your response or use voice input."}
                </span>

                <button
                  type="button"
                  className={`voice-input-button ${listening ? "voice-input-button--active" : ""
                    }`}
                  onClick={handleVoiceInput}
                  disabled={submitting}
                >
                  {listening ? <MicOff size={18} /> : <Mic size={18} />}
                  {listening ? "Stop speaking" : "Voice to text"}
                </button>
              </div>
            </section>

            {error && (
              <p className="recommendation-error" role="alert">
                {error}
              </p>
            )}

            <div className="recommendation-submit-area">
              <p>
                Review your decision before submitting.
                Your consultation and recommendation will
                be assessed together.
              </p>

              <button
                type="submit"
                className="primary-button recommendation-submit-button"
                disabled={!decision || !reasoning.trim() || submitting || checking}
              >
                {submitting ? "Submitting..." : "Submit Recommendation"}
                {submitting ? (
                  <span className="loading-spinner" />
                ) : (
                  <Send size={19} />
                )}
              </button>
            </div>
          </form>
        )}
      </section>

      <footer className="recommendation-footer">
        PHARMEDU <span>•</span> PRACTISE WITH PURPOSE
      </footer>
    </main>
  );
}
