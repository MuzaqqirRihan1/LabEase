import { useEffect, useState } from "react";
import AuthContext from "./AuthContext";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const [token, setToken] = useState(() =>
    sessionStorage.getItem("labease_token"),
  );

  const isLoading = Boolean(token && !user);

  // Restore authentication after refreshing the page
  useEffect(() => {
    if (!token || user) {
      return;
    }

    const controller = new AbortController();

    async function verifyToken() {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/auth/me`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          },
        );

        const data = await response.json();

        if (!response.ok || !data.user) {
          throw new Error("Authentication failed");
        }

        if (!controller.signal.aborted) {
          setUser(data.user);
        }
      } catch {
        if (!controller.signal.aborted) {
          sessionStorage.removeItem("labease_token");
          setToken(null);
          setUser(null);
        }
      }
    }

    verifyToken();

    return () => controller.abort();
  }, [token, user]);

  // Establish authenticated session
  function login(newToken, userData) {
    sessionStorage.setItem("labease_token", newToken);

    setToken(newToken);
    setUser(userData);
  }

  // Clear authenticated session
  function logout() {
    sessionStorage.removeItem("labease_token");

    setToken(null);
    setUser(null);
  }

  const value = {
    user,
    token,
    isLoading,
    isAuthenticated: Boolean(token && user),
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
