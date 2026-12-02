import { createContext, useContext, useEffect, useState } from "react";
import api from "../api";
import { setMoneyCurrency } from "../utils/money";
import { setThemeMode } from "../theme";
import { setLanguage } from "../i18n/strings";

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get("/settings");
        const s = res.data?.settings;
        if (s) {
          applySettings(s);
          setSettings(s);
        }
      } catch {
        // keep defaults
      } finally {
        setReady(true);
      }
    };
    load();
  }, []);

  const applySettings = (s) => {
    if (s?.currency) setMoneyCurrency(s.currency);
    if (s?.language) setLanguage(s.language);
    if (s?.theme) setThemeMode(s.theme);
  };

  const refresh = async () => {
    try {
      const res = await api.get("/settings");
      if (res.data?.settings) {
        applySettings(res.data.settings);
        setSettings(res.data.settings);
      }
    } catch {}
  };

  return (
    <SettingsContext.Provider value={{ settings, refresh }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
