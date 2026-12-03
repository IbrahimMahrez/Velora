import { createContext, useContext, useState } from "react";
import { clearSession } from "../utils/session";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("user");

    try {
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(
    localStorage.getItem("token")
  );

  const login = (userData, userToken) => {
    // A different account than last time: never reuse or replay the
    // previous user's cached data or queued mutations.
    try {
      const last = localStorage.getItem("velora-last-user");
      // Also clear caches left by older versions that did not record an owner.
      if (!last || (userData?._id && last !== String(userData._id))) {
        clearSession();
      }
      if (userData?._id) {
        localStorage.setItem("velora-last-user", String(userData._id));
      }
    } catch {
      // ignore
    }
    localStorage.setItem("token", userToken);
    localStorage.setItem("user", JSON.stringify(userData));

    setToken(userToken);
    setUser(userData);
  };

  const logout = () => {
    clearSession();

    setToken(null);
    setUser(null);
  };

  const updateUser = (patch) => {
    setUser((prev) => {
      const next =
        typeof patch === "function" ? patch(prev) : { ...(prev || {}), ...patch };
      try {
        if (next) localStorage.setItem("user", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        updateUser,
        token,
        isAuthenticated: !!token,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
