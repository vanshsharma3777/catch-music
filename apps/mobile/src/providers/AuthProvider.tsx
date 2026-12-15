
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getToken, setToken } from "../lib/authStore";

type Status = "loading" | "signedOut" | "signedIn";

type AuthContextType = {
  status: Status;
  signIn: (idToken: string) => Promise<void>;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextType | null>(null);
export function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    const initialize = async () => {
      try {
        const token = await getToken();
        setStatus(token ? "signedIn" : "signedOut");
      } catch {
        setStatus("signedOut");
      }
    };

    void initialize();
  }, []);

  const signIn = useCallback(async (idToken: string) => {   
    const response = await fetch(
      "https://catchmusic.me/api/auth/mobile-login",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ idToken }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Google login failed");
    }

    await setToken(data.token);
    setStatus("signedIn");
  }, []);

  const signOut = useCallback(() => {
    void setToken(null);
    setStatus("signedOut");
  }, []);

  const value = useMemo(
    () => ({ status, signIn, signOut }),
    [status, signIn, signOut]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
