import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Mic,
  MicOff,
  Send,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  submitRecommendation,
  type CareDecision,
} from "../../services/recommendationApi";
import { runAssessment } from "../../services/assessmentApi";
import "../../styles/care.css";

const decisions: { value: CareDecision; label: string; description: string }[] = [
  { value: "urgent_referral", label: "Urgent referral", description: "The patient requires urgent medical assessment." },
  { value: "routine_gp_appointment", label: "Routine GP appointment", description: "The patient should arrange a routine medical review." },
  { value: "recommend_otc_analgesia", label: "Recommend OTC analgesia", description: "An appropriate over-the-counter analgesic may be recommended." },
  { value: "reassure_self_care", label: "Reassure and self-care", description: "Provide reassurance and suitable self-care advice." },
];

type Recognition = {
  lang: string;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
};

type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

function Assessing({ sessionId }: { sessionId: string }) {
  const navigate = useNavigate();
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setError("");
    runAssessment(sessionId)
      .then(() => active && setDone(true))
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Assessment could not be completed.");
      });
    return () => {
      active = false;
    };
  }, [sessionId, attempt]);

  return (
    <div className="care-panel care-assess">
      <div className={done ? "care-ring care-ring--done" : error ? "care-ring care-ring--stopped" : "care-ring"}>
        <span>{done ? <CheckCircle2 size={44} /> : <ClipboardCheck size={44} />}</span>
      </div>
      <span className="care-eyebrow">Performance assessment</span>
      <h2>
        {done
          ? "Your assessment is ready"
          : error
            ? "Assessment interrupted"
            : "Assessing your consultation"}
      </h2>
      {error ? (
        <>
          <p className="care-intro">{error}</p>
          <button className="primary-button care-submit" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
        </>
      ) : done ? (
        <>
          <p className="care-intro">See what you did well and what to improve.</p>
          <button
            className="primary-button care-submit"
            onClick={() => navigate(`/results/${sessionId}`, { replace: true })}
          >
            View assessment results
          </button>
        </>
      ) : (
        <ul className="care-steps">
          {["Information you gathered", "Your care decision", "Patient safety checks"].map((step) => (
            <li key={step}>
              <ShieldCheck size={18} /> {step}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function CareOverlay({
  sessionId,
  submitted,
}: {
  sessionId: string;
  submitted: boolean;
}) {
  const [decision, setDecision] = useState<CareDecision | "">("");
  const [reasoning, setReasoning] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  // Turns on the warnings after the first attempt to submit
  const [tried, setTried] = useState(false);
  const missingDecision = tried && !decision;
  const missingReason = tried && !reasoning.trim();
  const recognition = useRef<Recognition | null>(null);

  useEffect(() => () => recognition.current?.abort(), []);

  function toggleVoice() {
    if (listening) {
      recognition.current?.abort();
      setListening(false);
      return;
    }
    const w = window as SpeechWindow;
    const Api = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Api) {
      setError("Voice typing is not supported in this browser.");
      return;
    }
    const rec = new Api();
    rec.lang = "en-NG";
    rec.onresult = (e) => {
      const heard = e.results[0][0].transcript;
      setReasoning((text) => `${text} ${heard}`.trim());
    };
    rec.onerror = (e) => setError(`Voice typing stopped (${e.error}). You can type instead.`);
    rec.onend = () => setListening(false);
    recognition.current = rec;
    setError("");
    try {
      rec.start();
      setListening(true);
    } catch {
      setError("Voice could not start. You can type instead.");
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setTried(true);
    if (!decision || !reasoning.trim() || sending) return;
    recognition.current?.abort();
    setSending(true);
    setError("");
    try {
      await submitRecommendation(sessionId, { decision, reasoning: reasoning.trim() });
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your recommendation was not sent.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="care-overlay" role="dialog" aria-modal="true" aria-label="Care recommendation and assessment">
      {submitted || sent ? (
        <Assessing sessionId={sessionId} />
      ) : (
        <form className="care-panel" onSubmit={submit} noValidate>
          <header className="care-head">
            <span className="care-head-icon"><Stethoscope size={26} /></span>
            <div>
              <span className="care-eyebrow">Final decision</span>
              <h2>What is your care recommendation?</h2>
            </div>
          </header>

          <h3 className="care-label"><b>1</b> Select your care decision</h3>
          <div className="care-decision-options">
            {decisions.map((item) => (
              <label
                key={item.value}
                className={`care-decision-option ${decision === item.value ? "care-decision-option--selected" : ""}`}
              >
                <input
                  type="radio"
                  name="careDecision"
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
          {missingDecision && (
            <p className="care-warning" role="alert">
              <AlertCircle size={16} /> Please select a care decision.
            </p>
          )}

          <h3 className="care-label"><b>2</b> Write your recommendation</h3>
          <textarea
            className={missingReason ? "care-text care-text--missing" : "care-text"}
            rows={4}
            value={reasoning}
            onChange={(e) => setReasoning(e.target.value)}
            placeholder="What do you advise, and why? Mention symptoms and safety concerns."
            aria-label="Write your recommendation"
            aria-invalid={missingReason}
          />
          {missingReason && (
            <p className="care-warning" role="alert">
              <AlertCircle size={16} /> Please type or speak your recommendation.
            </p>
          )}
          <button type="button" className="voice-input-button" onClick={toggleVoice}>
            {listening ? <MicOff size={18} /> : <Mic size={18} />}
            {listening ? "Stop speaking" : "Voice to text"}
          </button>
          {error && <p className="recommendation-error" role="alert">{error}</p>}
          <button
            type="submit"
            className="primary-button care-submit"
            disabled={sending}
          >
            {sending ? "Submitting..." : "Submit Recommendation"} <Send size={18} />
          </button>
        </form>
      )}
    </div>
  );
}