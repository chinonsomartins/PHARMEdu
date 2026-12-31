import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  MessageSquare,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import PharmacyScene from "./PharmacyScene";
import {
  getSession,
  sendMessage,
  type ChatMessage,
  type SessionDetails,
} from "../../services/consultationApi";
import "../../styles/pharmacy.css";

type Recognition = {
  lang: string;
  interimResults: boolean;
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

const voiceErrors: Record<string, string> = {
  "not-allowed": "The microphone is blocked. Allow it beside the address bar.",
  "service-not-allowed": "This browser does not allow voice typing. Try Chrome or Edge.",
  "audio-capture": "No microphone was found.",
  network: "Voice typing could not reach its online service. Check your network.",
  "no-speech": "I did not hear anything. Tap the mic and try again.",
};

function patientVoice() {
  const english = window.speechSynthesis
    .getVoices()
    .filter((voice) => voice.lang.startsWith("en"));
  return (
    english.find((voice) =>
      /female|aria|jenny|zira|samantha|ezinne/i.test(voice.name)
    ) ?? english[0]
  );
}

// If 3D cannot run on a device, the consultation still works through chat
class SceneBoundary extends Component<
  { children: ReactNode; onFail: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function PharmacyPage() {
  const navigate = useNavigate();
  const { sessionId } = useParams();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<SessionDetails["status"] | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [talking, setTalking] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [notice, setNotice] = useState("");
  const [muted, setMuted] = useState(false);
  const [replay, setReplay] = useState(0);
  const recognition = useRef<Recognition | null>(null);

  const isActive = status === "active";
  const isSubmitted = status === "submitted" || status === "completed";
  const lastReply = [...messages].reverse().find((m) => m.role === "patient");
  const speech = sending ? "..." : lastReply?.content ?? "";

  useEffect(() => {
    if (!sessionId) return;
    let active = true;
    getSession(sessionId)
      .then((session) => {
        if (!active) return;
        setMessages(session.messages);
        setStatus(session.status);
      })
      .catch(() => {
        if (active) setNotice("This consultation could not be loaded.");
      });
    return () => {
      active = false;
    };
  }, [sessionId]);

  // Read each patient reply aloud using the browser's own voices
  useEffect(() => {
    if (!arrived || !lastReply || muted || !("speechSynthesis" in window)) return;
    const timer = window.setTimeout(() => {
      const utterance = new SpeechSynthesisUtterance(lastReply.content);
      const voice = patientVoice();
      if (voice) utterance.voice = voice;
      utterance.rate = 0.95;
      utterance.onstart = () => setTalking(true);
      utterance.onend = () => setTalking(false);
      utterance.onerror = () => setTalking(false);
      window.speechSynthesis.speak(utterance);
    }, 150);
    return () => {
      window.clearTimeout(timer);
      window.speechSynthesis.cancel();
      setTalking(false);
    };
  }, [arrived, lastReply?.messageId, muted, replay]);

  useEffect(() => () => recognition.current?.abort(), []);

  function useChatInstead(reason: string) {
    setNotice(reason);
    setChatOpen(true);
  }

  async function toggleMic() {
    if (listening) {
      recognition.current?.abort();
      setListening(false);
      return;
    }
    const w = window as SpeechWindow;
    const Api = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Api) {
      useChatInstead("Voice typing is not supported here. Try Chrome or Edge, or type.");
      return;
    }
    // Stop the patient's voice so the mic does not pick it up
    window.speechSynthesis?.cancel();
    setNotice("");
    try {
      // Ask for microphone permission first
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
    } catch {
      useChatInstead("The microphone is blocked or missing. Check your browser and Windows settings.");
      return;
    }
    let heard = false;
    let failed = false;
    const rec = new Api();
    rec.lang = "en-NG";
    rec.interimResults = true;
    rec.onresult = (e) => {
      heard = true;
      setInput(Array.from(e.results, (result) => result[0].transcript).join(""));
    };
    rec.onerror = (e) => {
      failed = true;
      const text = voiceErrors[e.error] ?? `Voice typing stopped (${e.error}).`;
      if (e.error === "no-speech") setNotice(text);
      else useChatInstead(text);
    };
    rec.onend = () => {
      setListening(false);
      if (!heard && !failed) setNotice(voiceErrors["no-speech"]);
    };
    recognition.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      useChatInstead("Voice could not start. Type instead.");
    }
  }

  async function send() {
    const message = input.trim();
    if (!message || !sessionId || sending || !isActive) return;
    setSending(true);
    setNotice("");
    setInput("");
    try {
      const reply = await sendMessage(sessionId, { message });
      setMessages((all) => [...all, reply.learnerMessage, reply.patientReply]);
    } catch {
      setInput(message);
      setNotice("Your message was not sent. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
    <main className="pharmacy-screen">
      <SceneBoundary onFail={() => useChatInstead("3D is unavailable on this device.")}>
        <PharmacyScene speech={speech} talking={talking} onArrive={() => setArrived(true)} />
      </SceneBoundary>

      <header className="pharmacy-top">
        <button onClick={() => navigate("/dashboard")}>
          <ArrowLeft size={18} /> Dashboard
        </button>
        {(isActive || isSubmitted) && (
          <button
            className="pharmacy-primary"
            disabled={sending}
            onClick={() =>
              isSubmitted
                ? navigate(`/consultation/${sessionId}/assessing`)
                : setConfirmEnd(true)
            }
          >
            {isSubmitted ? "Continue to assessment" : "End consultation"}
          </button>
        )}
      </header>

      {chatOpen && (
        <aside className="pharmacy-chat" aria-label="Consultation chat">
          <button aria-label="Close chat" onClick={() => setChatOpen(false)}>
            <X size={18} />
          </button>
          <button onClick={() => { setMuted(false); setReplay((n) => n + 1); }}>
            <Volume2 size={16} /> Hear again
          </button>
          {messages.map((m) => (
            <p key={m.messageId} className={`pharmacy-line pharmacy-line--${m.role}`}>
              <strong>{m.role === "learner" ? "You" : "Patient"}</strong>
              {m.content}
            </p>
          ))}
        </aside>
      )}

      <footer className="pharmacy-controls">
        {notice && <p role="alert">{notice}</p>}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <button
            type="button"
            className={listening ? "pharmacy-mic pharmacy-mic--on" : "pharmacy-mic"}
            onClick={() => void toggleMic()}
            disabled={!isActive || sending}
            aria-label={listening ? "Stop listening" : "Speak to the patient"}
          >
            {listening ? <MicOff size={24} /> : <Mic size={24} />}
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={listening ? "Listening..." : "Tap the mic and ask, or type"}
            aria-label="Your question"
            disabled={!isActive || sending}
          />
          <button type="submit" disabled={!input.trim() || !isActive || sending} aria-label="Send">
            <Send size={20} />
          </button>
          <button
            type="button"
            onClick={() => {
              if (muted) setMuted(false);
              else setMuted(true);
            }}
            aria-label={muted ? "Turn patient voice on" : "Mute patient voice"}
          >
            {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
          </button>
          <button type="button" onClick={() => setChatOpen((open) => !open)} aria-label="Open chat">
            <MessageSquare size={20} />
          </button>
        </form>
      </footer>

    </main>

      {confirmEnd && (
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
            <h2 id="end-consultation-title">End consultation?</h2>
            <p>
              Are you sure you want to finish speaking with this patient and
              proceed to your care recommendation?
            </p>
            <div className="end-consultation-actions">
              <button className="cancel-consultation-button" onClick={() => setConfirmEnd(false)}>
                Continue Consultation
              </button>
              <button
                className="confirm-consultation-button"
                onClick={() => navigate(`/recommendation/${sessionId}`)}
              >
                Yes, End Consultation
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}