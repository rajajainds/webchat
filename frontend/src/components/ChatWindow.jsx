import EmojiPicker from "emoji-picker-react";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "../ThemeContext.jsx";
import Avatar from "./Avatar.jsx";

export default function ChatWindow({ conv, meId, messages, hasMore, online, onSend, onBack, onLoadOlder }) {
  const { mode } = useTheme();
  const [text, setText] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const bottom = useRef(null);

  useEffect(() => { bottom.current?.scrollIntoView({ block: "end" }); }, [messages.length, conv.id]);
  useEffect(() => { setText(""); setShowEmoji(false); }, [conv.id]);

  function submit() {
    if (!text.trim()) return;
    if (onSend(text)) setText("");
  }

  function onKeyDown(e) {
    // While typing Hindi with an IME, Enter confirms the word. Do not send then.
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <section className="window">
      <header className="row head">
        <button type="button" className="icon-btn back" onClick={onBack} aria-label="Back">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <Avatar initials={conv.other.initials} seed={conv.other.username} />
        <span className="grow">
          <b>{conv.other.display_name}</b>
          <br />
          <span className="muted small">@{conv.other.username}</span>
        </span>
        {!online && <span className="muted small">Reconnecting...</span>}
      </header>

      <div className="messages">
        {hasMore && (
          <div className="center">
            <button type="button" className="link small" onClick={onLoadOlder}>
              Load older messages
            </button>
          </div>
        )}
        {messages.map((m) => (
          <div
            key={m.client_msg_id}
            className={`bubble ${m.sender_id === meId ? "mine" : "theirs"} ${m.pending ? "pending" : ""}`}
          >
            {m.text}
            <span className="stamp">
              {m.pending
                ? "sending..."
                : new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          </div>
        ))}
        <div ref={bottom} />
      </div>

      {showEmoji && (
        <div className="emoji">
          <EmojiPicker
            theme={mode === "dark" ? "dark" : "light"}
            height={320}
            width="100%"
            onEmojiClick={(e) => setText((t) => t + e.emoji)}
          />
        </div>
      )}

      <div className="composer">
        <button
          type="button"
          className="icon"
          onClick={() => setShowEmoji((s) => !s)}
          aria-label="Toggle emoji picker"
          title="Emoji"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M8 14s1.5 2 4 2 4-2 4-2" />
            <line x1="9" y1="9" x2="9.01" y2="9" />
            <line x1="15" y1="9" x2="15.01" y2="9" />
          </svg>
        </button>
        <textarea
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Type a message..."
          maxLength={2000}
        />
        <button type="button" className="send-btn" onClick={submit} disabled={!text.trim()}>
          <span>Send</span>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="22" y1="2" x2="11" y2="13" />
            <polygon points="22 2 15 22 11 13 2 9 22 2" />
          </svg>
        </button>
      </div>
    </section>
  );
}
