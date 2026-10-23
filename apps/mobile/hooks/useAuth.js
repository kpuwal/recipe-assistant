import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { setAccessToken, setUnauthorizedHandler } from "../services/api";
import { signInWithGoogle, signOutGoogle } from "../services/auth";
import { clearSession, loadSession, saveSession } from "../services/tokenStorage";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    let active = true;

    const restore = async () => {
      try {
        const stored = await loadSession();
        if (active && stored) {
          setAccessToken(stored.accessToken);
          setSession(stored);
        }
      } catch (error) {
        console.error("Session restore failed:", error);
      } finally {
        if (active) setLoading(false);
      }
    };

    restore();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setSession(null);
      setAccessToken(null);
      clearSession().catch(() => {});
    });

    return () => setUnauthorizedHandler(null);
  }, []);

  const signIn = useCallback(async () => {
    setSigningIn(true);
    try {
      const nextSession = await signInWithGoogle();
      if (!nextSession) return null;

      await saveSession(nextSession);
      setAccessToken(nextSession.accessToken);
      setSession(nextSession);
      return nextSession;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setSession(null);
    setAccessToken(null);
    await clearSession().catch(() => {});
    await signOutGoogle();
  }, []);

  const value = useMemo(
    () => ({
      session,
      loading,
      signingIn,
      signIn,
      signOut,
      isAuthenticated: Boolean(session),
    }),
    [session, loading, signingIn, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export default useAuth;
