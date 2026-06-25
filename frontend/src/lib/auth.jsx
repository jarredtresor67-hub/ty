import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("ellia_user") || "null"); }
    catch { return null; }
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("ellia_token");
    if (token && !user) {
      setLoading(true);
      api.get("/auth/me").then((r) => {
        setUser(r.data);
        localStorage.setItem("ellia_user", JSON.stringify(r.data));
      }).catch(() => {}).finally(() => setLoading(false));
    }
  }, []);

  const refreshUser = async () => {
    try {
      const r = await api.get("/auth/me");
      setUser(r.data);
      localStorage.setItem("ellia_user", JSON.stringify(r.data));
      return r.data;
    } catch { return null; }
  };

  const login = (token, userObj) => {
    localStorage.setItem("ellia_token", token);
    localStorage.setItem("ellia_user", JSON.stringify(userObj));
    setUser(userObj);
  };

  const logout = () => {
    localStorage.removeItem("ellia_token");
    localStorage.removeItem("ellia_user");
    setUser(null);
  };

  return (
    <AuthCtx.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthCtx.Provider>
  );
}

export const useAuth = () => useContext(AuthCtx);
