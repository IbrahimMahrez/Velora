import { createContext, useContext, useState, useEffect } from "react";
import * as SecureStore from "expo-secure-store";
import api from "../api";

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      try {
        const token = await SecureStore.getItemAsync("velora_token");
        if (token) {
          try {
            const res = await api.get("/users/profile");
            setUser(res.data?.user || res.data?.profile || res.data);
          } catch (e) {
            await SecureStore.deleteItemAsync("velora_token");
          }
        }
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const login = async (userData, userToken) => {
    await SecureStore.setItemAsync("velora_token", userToken);
    setUser(userData || { name: "User", email: "" });
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Clear the local session even while offline.
    } finally {
      await SecureStore.deleteItemAsync("velora_token");
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
