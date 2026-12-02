import { createContext, useContext, useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { setThemeMode, getThemeMode, theme } from "../theme";

export const ThemeContext = createContext({
  theme: "dark",
  toggleTheme: () => {},
});

export const ThemeProvider = ({ children }) => {
  const [themeMode, setThemeModeState] = useState("dark");

  useEffect(() => {
    const init = async () => {
      try {
        const saved = await SecureStore.getItemAsync("velora_theme");
        if (saved === "dark" || saved === "light") {
          setThemeMode(saved);
          setThemeModeState(saved);
        } else {
          setThemeMode("dark");
          setThemeModeState("dark");
        }
      } catch {
        setThemeMode("dark");
        setThemeModeState("dark");
      }
    };
    init();
  }, []);

  const toggleTheme = async () => {
    const newMode = themeMode === "light" ? "dark" : "light";
    setThemeMode(newMode);
    setThemeModeState(newMode);
    try {
      await SecureStore.setItemAsync("velora_theme", newMode);
    } catch {}
  };

  return (
    <ThemeContext.Provider value={{ theme: themeMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  return ctx;
};
