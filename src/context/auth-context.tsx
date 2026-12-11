"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { api, setAuthToken, setSessionEndedHandler } from "@/lib/api-client";
import type { AuthResponse, User } from "@/lib/types";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  updateUser: (user: User) => void;
  /** Swaps in a new token for this session (after a password change signed out the old one). */
  replaceToken: (token: string) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// Token lives in memory + sessionStorage (cleared when the tab closes) rather than
// localStorage, to limit the window an XSS payload could exfiltrate it.
const SESSION_KEY = "coinstead_session";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const stored = sessionStorage.getItem(SESSION_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as AuthResponse;
      setAuthToken(parsed.token);
      setToken(parsed.token);
      setUser(parsed.user);
    }
    setLoading(false);
  }, []);

  function applySession(session: AuthResponse) {
    setAuthToken(session.token);
    setToken(session.token);
    setUser(session.user);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }

  async function login(email: string, password: string) {
    const session = await api.post<AuthResponse>("/auth/login", { email, password });
    applySession(session);
  }

  async function register(email: string, password: string, name: string) {
    const session = await api.post<AuthResponse>("/auth/register", { email, password, name });
    applySession(session);
  }

  const logout = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
    sessionStorage.removeItem(SESSION_KEY);
    router.push("/login");
  }, [router]);

  // Called after a profile update so the rest of the app (name in the sidebar,
  // currency everywhere money is shown) reflects the change immediately.
  function updateUser(nextUser: User) {
    setUser(nextUser);
    if (token) sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token, user: nextUser }));
  }

  function replaceToken(nextToken: string) {
    if (user) applySession({ token: nextToken, user });
  }

  // A signed-in request came back 401: this session expired or was signed out
  // elsewhere. Clear it and go to the login page instead of failing quietly.
  useEffect(() => {
    setSessionEndedHandler(() => {
      toast.info("You've been signed out. Please log in again.");
      logout();
    });
    return () => setSessionEndedHandler(null);
  }, [logout]);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, updateUser, replaceToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
