import { clearSnapshots } from "./offlineCache";
import { clearOutbox } from "./offlineQueue";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export function clearSession() {
  const token = localStorage.getItem("token");
  if (token) {
    fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      keepalive: true,
    }).catch(() => {});
  }

  clearOutbox();
  void clearSnapshots();
  localStorage.removeItem("velora-last-user");
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}
