import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { API_BASE } from "../lib/api";
import { getToken, hydrateToken, onUnauthorized, setToken } from "../lib/authStore";
import { getGoogleIdToken, googleSignOut } from "../lib/auth/google";
import { resetLikes } from "../lib/likedStore";
import { resetLikedLibrary } from "../lib/likedLibrary";
import { clearRecentSongs } from "../lib/recentSongs";

type Status = "loading" | "signedOut" | "signedIn";

type AuthContextType = {
  status: Status;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const signingOut = useRef(false);

  const signOut = useCallback(async () => {
    if (signingOut.current) return;
    signingOut.current = true;
    try {
      await setToken(null);
      resetLikes();
      resetLikedLibrary();
      clearRecentSongs();
      setStatus("signedOut");
      await googleSignOut(); 
    } finally {
      signingOut.current = false;
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const idToken = await getGoogleIdToken();

    let res: Response;
    console.log("hitting " , API_BASE)
    try {
      res = await fetch(`${API_BASE}/api/auth/mobile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
    } catch {
      await googleSignOut();
      throw new Error("Can't reach the server. Check your connection.");
    }

    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.token) {
      await googleSignOut();
      throw new Error(json?.error || "Sign in failed. Please try again.");
    }

    await setToken(json.token);
    setStatus("signedIn");
  }, []);

  useEffect(() => {
    let alive = true;

    (async () => {
      const saved = await hydrateToken();
      if (!alive) return;
      setStatus(saved ? "signedIn" : "signedOut");
      if (!saved) return;

      try {
        const res = await fetch(`${API_BASE}/api/auth/mobile/refresh`, {
          method: "POST",
          headers: { Authorization: `Bearer ${saved}` },
        });
        if (res.status === 401) return void (alive && signOut());
        const json = await res.json().catch(() => null);
        if (res.ok && json?.token && getToken() === saved) await setToken(json.token);
      } catch {
      }
    })();

    return () => {
      alive = false;
    };
  }, [signOut]);

  useEffect(() => onUnauthorized(() => void signOut()), [signOut]);

  const value = useMemo(
    () => ({ status, signInWithGoogle, signOut }),
    [status, signInWithGoogle, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}