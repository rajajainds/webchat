import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../AuthContext.jsx";

let gsiPromise = null;
function loadGsi() {
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google);
  if (gsiPromise) return gsiPromise;
  gsiPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.defer = true;
    s.onload = () => resolve(window.google);
    s.onerror = () => {
      gsiPromise = null;
      reject(new Error("Could not load Google Sign-In script"));
    };
    document.head.appendChild(s);
  });
  return gsiPromise;
}

export default function GoogleButton({ onError, label = "Continue with Google" }) {
  const { afterSignup } = useAuth();
  const nav = useNavigate();
  const [clientId, setClientId] = useState(import.meta.env.VITE_GOOGLE_CLIENT_ID || "");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (clientId) return;
    let active = true;
    api("/auth/config", {}, false)
      .then((cfg) => {
        if (active && cfg?.google_client_id) setClientId(cfg.google_client_id);
      })
      .catch(() => { /* backend may be offline or unconfigured */ });
    return () => { active = false; };
  }, [clientId]);

  async function handleClick() {
    onError?.("");
    if (!clientId) {
      onError?.("Google Sign-In is not configured yet. Set GOOGLE_CLIENT_ID in backend/.env.");
      return;
    }
    setBusy(true);
    try {
      const google = await loadGsi();
      const tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: "openid email profile",
        callback: async (resp) => {
          if (resp.error || !resp.access_token) {
            setBusy(false);
            if (resp.error !== "popup_closed_by_user") {
              onError?.(resp.error_description || "Google Sign-In was cancelled.");
            }
            return;
          }
          try {
            const tokens = await api("/auth/google", { method: "POST", body: { access_token: resp.access_token } }, false);
            await afterSignup(tokens);
            nav("/");
          } catch (err) {
            onError?.(err.message);
          } finally {
            setBusy(false);
          }
        },
        error_callback: () => {
          setBusy(false);
          onError?.("Google popup could not open. Check popup blockers or try again.");
        },
      });
      tokenClient.requestAccessToken({ prompt: "select_account" });
    } catch (err) {
      setBusy(false);
      onError?.(err.message);
    }
  }

  return (
    <button type="button" className="google-btn" onClick={handleClick} disabled={busy}>
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
        <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
      </svg>
      <span>{busy ? "Connecting to Google..." : label}</span>
    </button>
  );
}
