import type { AuthSession, TokenResponse, UserRole } from "./types";

const STORAGE_KEY = "nexus_auth";

function decodeJwtPayload(token: string): Record<string, unknown> {
  try {
    const part = token.split(".")[1];
    if (!part) return {};
    const padded = part + "=".repeat((4 - (part.length % 4)) % 4);
    const json = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export function sessionFromTokens(tokens: TokenResponse): AuthSession {
  const claims = decodeJwtPayload(tokens.access_token);
  const role = String(claims.role || "viewer").toLowerCase() as UserRole;
  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    username: String(claims.username || claims.sub || "user"),
    role: ["admin", "analyst", "reviewer", "viewer"].includes(role) ? role : "viewer",
    userId: claims.sub ? String(claims.sub) : undefined,
  };
}

export function loadSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEY);
}
