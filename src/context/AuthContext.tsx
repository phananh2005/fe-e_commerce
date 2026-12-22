import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  getCurrentUserInfo,
  introspect,
  login,
  logout,
  type AuthTokens,
} from "../lib/api";
import {
  clearStoredSession,
  readStoredSession,
  writeStoredSession,
} from "../lib/authStorage";
import {
  decodeJwtClaims,
  extractRoles,
  extractUsername,
} from "../lib/jwt";

export type AuthStatus = "checking" | "authenticated" | "unauthenticated";

export interface AuthSession {
  user: {
    uuid?: string;
    username: string;
    avatarUrl?: string | null;
    roles: string[];
  };
  tokens: AuthTokens;
}

interface AuthContextValue {
  status: AuthStatus;
  session: AuthSession | null;
  error: string;
  setError: (value: string) => void;
  signIn: (payload: {
    username: string;
    password: string;
  }) => Promise<AuthSession>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("checking");
  const [session, setSession] = useState<AuthSession | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const bootstrap = async () => {
      const storedSession = readStoredSession();

      if (!storedSession?.tokens?.accessToken) {
        setStatus("unauthenticated");
        setSession(null);
        return;
      }

      try {
        const tokenInfo = await introspect(storedSession.tokens.accessToken);

        if (!tokenInfo?.active) {
          clearStoredSession();
          setSession(null);
          setStatus("unauthenticated");
          return;
        }

        // Roles live in the access token's JWT claims — decode them
        // directly so we never depend on a second profile call.
        const claims = decodeJwtClaims(storedSession.tokens.accessToken);
        const tokenRoles = extractRoles(claims);

        const nextSession: AuthSession = {
          ...storedSession,
          user: {
            uuid: storedSession.user.uuid,
            username:
              tokenInfo.username ||
              extractUsername(claims, storedSession.user.username),
            roles: tokenRoles.length
              ? tokenRoles
              : storedSession.user.roles ?? [],
          },
        };

        try {
          const currentUser = await getCurrentUserInfo(storedSession.tokens.accessToken);
          if (currentUser.uuid) nextSession.user.uuid = currentUser.uuid;
          nextSession.user.avatarUrl = currentUser.avatarUrl;
        } catch {
          // ignore
        }

        writeStoredSession(nextSession);
        setSession(nextSession);
        setStatus("authenticated");
      } catch {
        clearStoredSession();
        setSession(null);
        setStatus("unauthenticated");
      }
    };

    void bootstrap();
  }, []);

  const signIn = useCallback(async ({
    username,
    password,
  }: {
    username: string;
    password: string;
  }) => {
    setError("");

    const tokens = await login({ username, password });
    // Roles live in the access token's JWT claims — decode them directly
    // so a failing profile lookup can't downgrade the session to a
    // customer and bounce admins to the shop.
    const claims = decodeJwtClaims(tokens.accessToken);
    const tokenRoles = extractRoles(claims);
    const nextSession: AuthSession = {
      user: {
        username: extractUsername(claims, username),
        roles: tokenRoles,
      },
      tokens,
    };

    try {
      const currentUser = await getCurrentUserInfo(tokens.accessToken);
      // Prefer the server profile when it returns roles, otherwise keep
      // the claims decoded from the token.
      nextSession.user.roles = currentUser.roles?.length
        ? currentUser.roles
        : tokenRoles;
      if (currentUser.username) {
        nextSession.user.username = currentUser.username;
      }
      nextSession.user.uuid = currentUser.uuid;
      nextSession.user.avatarUrl = currentUser.avatarUrl;
    } catch {
      // Keep the roles/username decoded from the JWT claims.
    }

    writeStoredSession(nextSession);
    setSession(nextSession);
    setStatus("authenticated");
    return nextSession;
  }, []);

  const signOut = useCallback(async () => {
    setError("");

    // Read tokens from storage: they may have been rotated by a silent refresh.
    const current = readStoredSession()?.tokens;
    try {
      if (current?.accessToken && current?.refreshToken) {
        await logout(current.accessToken, current.refreshToken);
      }
    } catch {
      // Ignore network/logout errors — clear the session regardless.
    } finally {
      clearStoredSession();
      setSession(null);
      setStatus("unauthenticated");
    }
  }, []);

  const value = useMemo(
    () => ({ status, session, error, setError, signIn, signOut }),
    [status, session, error, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}

/** Admins land in the admin console; everyone else goes to the shop. */
export function getHomePathForRoles(roles: string[] | undefined) {
  return roles?.some(r => ["ROLE_SUPER_ADMIN", "ROLE_STORE_ADMIN"].includes(r)) ? "/admin/dashboard" : "/";
}
