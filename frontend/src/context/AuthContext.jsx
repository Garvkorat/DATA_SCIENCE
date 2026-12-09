import { createContext, useContext, useEffect, useMemo, useState } from "react";
import apiClient from "../services/apiClient.js";
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
 const [user, setUser] = useState(null);
 const [loading, setLoading] = useState(true);
 useEffect(() => {
  let alive = true;
  (async () => {
   try { await apiClient.get("/auth/csrf"); const { data } = await apiClient.get("/auth/me"); if (alive) setUser(data.data.user); }
   catch { if (alive) setUser(null); }
   finally { if (alive) setLoading(false); }
  })();
  return () => { alive = false; };
 }, []);
 const value = useMemo(() => ({
  user, loading,
  async login(credentials) { const { data } = await apiClient.post("/auth/login", credentials); setUser(data.data.user); return data.data.user; },
  async register(details) { return apiClient.post("/auth/register", details); },
  async logout() { try { await apiClient.post("/auth/logout"); } finally { setUser(null); } },
  async refreshUser() { const { data } = await apiClient.get("/auth/me"); setUser(data.data.user); return data.data.user; }
 }), [user, loading]);
 return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() { const context = useContext(AuthContext); if (!context) throw new Error("useAuth must be used inside AuthProvider."); return context; }