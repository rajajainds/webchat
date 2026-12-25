// Find a person by username (prefix match) and open a chat with them.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import Avatar from "./Avatar.jsx";

export default function SearchBox({ onOpen }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (q.length < 2) { setResults([]); return; }
    const t = setTimeout(async () => { // wait 300ms after typing stops
      try { setResults(await api(`/users/search?q=${encodeURIComponent(q)}`)); setError(""); }
      catch (e) { setError(e.message); }
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  async function open(username) {
    try {
      onOpen(await api("/conversations", { method: "POST", body: { username } }));
      setQ("");
    } catch (e) { setError(e.message); }
  }

  return (
    <div className="search">
      <div className="input-wrap">
        <span className="input-icon">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </span>
        <input
          placeholder="Search username..."
          value={q}
          onChange={(e) => setQ(e.target.value.toLowerCase())}
          maxLength={20}
        />
      </div>
      {error && <p className="error small" style={{ marginTop: 6 }}>{error}</p>}
      {q.length >= 2 && results.length === 0 && !error && (
        <p className="muted small" style={{ marginTop: 8 }}>No users found</p>
      )}
      {results.length > 0 && (
        <div className="search-results">
          {results.map((u) => (
            <button key={u.id} className="row" onClick={() => open(u.username)}>
              <Avatar initials={u.initials} seed={u.username} size={36} />
              <span>
                <b>{u.display_name}</b>
                <br />
                <span className="muted small">@{u.username}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
