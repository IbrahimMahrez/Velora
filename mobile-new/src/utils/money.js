// Global currency-aware formatting.
// SettingsScreen updates the active currency via setMoneyCurrency().
let activeCurrency = "EGP";
const VALID = new Set(["EGP", "USD", "EUR"]);

export const setMoneyCurrency = (code) => {
  const normalized = String(code || "EGP").toUpperCase();
  activeCurrency = VALID.has(normalized) ? normalized : "EGP";
};

export const getMoneyCurrency = () => activeCurrency;

const format = (value, digits = 0) => {
  const n = Number(value) || 0;
  try {
    return new Intl.NumberFormat("en-EG", {
      style: "currency",
      currency: activeCurrency,
      maximumFractionDigits: digits,
    }).format(n);
  } catch {
    return `${n.toFixed(digits)} ${activeCurrency}`;
  }
};

export const formatMoney = (value) => format(value);

export const formatMoneyExact = (value) => format(value, 2);
