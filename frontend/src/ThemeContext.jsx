import { createContext, useContext, useEffect, useState } from "react";

const ThemeCtx = createContext(null);
export const useTheme = () => useContext(ThemeCtx);

function readMode() {
  try {
    const v = localStorage.getItem("webchat_mode");
    return v === "light" || v === "dark" ? v : "dark";
  } catch {
    return "dark";
  }
}

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState(readMode);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", mode);
    try {
      localStorage.setItem("webchat_mode", mode);
    } catch {
      /* ignore storage quota errors */
    }
  }, [mode]);

  const toggleMode = () => setMode((m) => (m === "dark" ? "light" : "dark"));

  return (
    <ThemeCtx.Provider value={{ mode, setMode, toggleMode }}>
      {children}
    </ThemeCtx.Provider>
  );
}
