// ======================================================
// VELORA MOBILE — DESIGN SYSTEM
// Mirrors the web frontend exactly (liquid-glass dark)
// ======================================================

const darkColors = {
  // Backgrounds
  bg: "#000000",
  bgPage: "#050505",
  card: "rgba(12, 12, 12, 0.7)",
  cardSolid: "#121212",
  cardElevated: "rgba(22, 22, 22, 0.98)",

  // Text
  text: "#ffffff",
  textStrong: "#f5f5f5",
  textDim: "rgba(255, 255, 255, 0.62)",
  textDimmer: "rgba(255, 255, 255, 0.42)",
  textFaint: "#777777",

  // Lines
  line: "rgba(255, 255, 255, 0.14)",
  lineStrong: "rgba(255, 255, 255, 0.26)",
  lineSoft: "rgba(255, 255, 255, 0.09)",

  // Fills
  fillGhost: "rgba(255, 255, 255, 0.05)",
  fillSolid: "rgba(255, 255, 255, 0.1)",
};

const lightColors = {
  // Backgrounds
  bg: "#f5f5f7",
  bgPage: "#eceff3",
  card: "rgba(255, 255, 255, 0.92)",
  cardSolid: "#ffffff",
  cardElevated: "#ffffff",

  // Text
  text: "#0b0b0c",
  textStrong: "#141414",
  textDim: "rgba(10, 10, 10, 0.62)",
  textDimmer: "rgba(10, 10, 10, 0.45)",
  textFaint: "#5b5b5b",

  // Lines
  line: "rgba(10, 10, 10, 0.12)",
  lineStrong: "rgba(10, 10, 10, 0.22)",
  lineSoft: "rgba(10, 10, 10, 0.08)",

  // Fills
  fillGhost: "rgba(10, 10, 10, 0.04)",
  fillSolid: "rgba(10, 10, 10, 0.09)",
};

export const colors = {
  // Backgrounds (default dark; swapped at runtime by setThemeMode)
  ...darkColors,

  // Brand accent
  primary: "#7d5cff",
  primaryLight: "#a78bfa",
  primarySoft: "#9b82ff",
  primaryDeep: "#6a4cff",

  // Status
  error: "#ff6666",
  errorSoft: "#fb7185",
  success: "#34d399",
  successStrong: "#10b981",
  warning: "#fb923c",
  info: "#60a5fa",

  // Category colors (web)
  expense: "#e11d48",
  bill: "#ea580c",
  subscription: "#2563eb",
  goal: "#059669",
  installment: "#7c3aed",
};

let currentMode = "dark";

export const setThemeMode = (mode) => {
  currentMode = mode === "light" ? "light" : "dark";
  const palette = currentMode === "light" ? lightColors : darkColors;
  Object.assign(colors, palette);
};

export const getThemeMode = () => currentMode;

export const fonts = {
  sora: "Sora_400Regular",
  soraLight: "Sora_200ExtraLight",
  soraMedium: "Sora_500Medium",
  soraSemiBold: "Sora_600SemiBold",
  mono: "JetBrainsMono_400Regular",
  system: "System",
};

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 28,
  pill: 999,
};

export const theme = { colors, fonts, radii };
export default theme;
