// Create the profile (first time) or edit it later. Initials show live.
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../AuthContext.jsx";
import AuthShell from "../components/AuthShell.jsx";
import Avatar from "../components/Avatar.jsx";

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const nav = useNavigate();
  const isNew = !user.profile_complete;
  const [form, setForm] = useState({
    username: user.username ?? "",
    first_name: user.first_name ?? "",
    last_name: user.last_name ?? "",
    bio: user.bio ?? "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: k === "username" ? e.target.value.toLowerCase() : e.target.value });

  const initials = (form.first_name.trim()[0] ?? "?").toUpperCase() + (form.last_name.trim()[0] ?? "").toUpperCase();

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      setUser(await api("/users/me/profile", { method: "PUT", body: form }));
      nav("/");
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <AuthShell>
      <form className="card" onSubmit={submit}>
        <div className="center" style={{ flexDirection: "column", gap: 10 }}>
          <div className="avatar-ring">
            <Avatar initials={initials} seed={form.username} size={72} />
          </div>
          <div>
            <h1 style={{ textAlign: "center" }}>{isNew ? "Create your profile" : "Edit profile"}</h1>
            <p className="muted small" style={{ textAlign: "center" }}>
              {isNew ? "Set your public identity on WebChat" : "Update how others see you"}
            </p>
          </div>
        </div>

        <label className="field">
          <span className="field-label">Username</span>
          <input placeholder="a-z, 0-9, . _" value={form.username} onChange={set("username")} maxLength={20} autoFocus />
        </label>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <label className="field">
            <span className="field-label">First name</span>
            <input placeholder="First name" value={form.first_name} onChange={set("first_name")} maxLength={50} />
          </label>
          <label className="field">
            <span className="field-label">Last name</span>
            <input placeholder="Optional" value={form.last_name} onChange={set("last_name")} maxLength={50} />
          </label>
        </div>

        <label className="field">
          <span className="field-label">Bio</span>
          <input placeholder="A short bio (optional)" value={form.bio} onChange={set("bio")} maxLength={160} />
        </label>

        {error && <p className="error-banner">{error}</p>}

        <button type="submit" className="primary" disabled={busy || !form.username || !form.first_name.trim()}>
          {busy ? "Saving..." : isNew ? "Continue to Chats" : "Save changes"}
        </button>

        <div className="card-footer" style={{ display: "flex", justifyContent: isNew ? "flex-end" : "space-between", alignItems: "center" }}>
          {!isNew && <Link to="/">Back to chats</Link>}
          <button type="button" className="link small" onClick={logout}>Log out</button>
        </div>
      </form>
    </AuthShell>
  );
}
