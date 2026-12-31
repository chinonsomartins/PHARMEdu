import { Bot, UserRound, Volume2, X } from "lucide-react";
import type { ChatMessage } from "../../services/consultationApi";
import "../../styles/chat.css";

type ChatPanelProps = {
  messages: ChatMessage[];
  submitted: boolean;
  onClose: () => void;
  onReplay: () => void;
};

export default function ChatPanel({ messages, submitted, onClose, onReplay }: ChatPanelProps) {
  return (
    <aside className="chatbox" aria-label="Consultation chat">
      <header className="chatbox-head">
        <span className="chatbox-avatar"><UserRound size={22} /></span>
        <div>
          <h2>Patient</h2>
          <small><i />{submitted ? "Consultation submitted" : "Consultation in progress"}</small>
        </div>
        <button className="chatbox-close" aria-label="Close chat" onClick={onClose}>
          <X size={18} />
        </button>
      </header>

      <div
        className="chatbox-body"
        ref={(list) => {
          if (list) list.scrollTop = list.scrollHeight;
        }}
      >
        {messages.map((message) => (
          <div key={message.messageId} className={`chatbox-row chatbox-row--${message.role}`}>
            {message.role === "patient" && (
              <span className="chatbox-bot"><Bot size={16} /></span>
            )}
            <div className="chatbox-bubble">
              <strong>{message.role === "learner" ? "You · Pharmacist" : "Patient"}</strong>
              <p>{message.content}</p>
            </div>
          </div>
        ))}
      </div>

      <button className="chatbox-replay" onClick={onReplay}>
        <Volume2 size={16} /> Hear again
      </button>
    </aside>
  );
}