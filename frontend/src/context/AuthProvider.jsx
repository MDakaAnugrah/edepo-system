import { useEffect, useState } from "react";
import api from "../lib/api.js";
import { AuthContext } from "./useAuth.js";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Saat halaman di-refresh, cek apakah masih login
  useEffect(() => {
    api("/auth/me")
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = async (username, password) => {
    const data = await api("/auth/login", {
      method: "POST",
      body: { username, password },
    });
    setUser(data.user);
  };

  const logout = async () => {
    await api("/auth/logout", { method: "POST" });
    setUser(null);
  };

  if (loading) return null;

  return <AuthContext value={{ user, login, logout }}>{children}</AuthContext>;
}
