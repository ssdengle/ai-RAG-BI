"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/components/AuthProvider";
import { Button, ErrorBanner, Input } from "@/components/ui";

export default function LoginPage() {
  const { session, loading, login, enterDemo } = useAuth();
  const router = useRouter();
  const [username, setUsername] = useState("analyst");
  const [password, setPassword] = useState("change-me");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && session) router.replace("/dashboard");
  }, [loading, session, router]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await login(username, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card form-grid" onSubmit={onSubmit}>
        <h1 className="login-brand">Nexus AI</h1>
        <p className="login-sub">Enterprise AI Business Intelligence</p>
        {error ? <ErrorBanner message={error} /> : null}
        <div>
          <label className="field-label">Username</label>
          <Input value={username} onChange={(e) => setUsername(e.target.value)} required />
        </div>
        <div>
          <label className="field-label">Password</label>
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <Button type="submit" variant="primary" disabled={submitting}>
          {submitting ? "Signing in…" : "Sign in"}
        </Button>
        <div className="login-divider">or</div>
        <Button type="button" onClick={enterDemo}>
          Continue in demo mode
        </Button>
        <p className="login-hint">
          Sample companies, documents, search, and answers. No API required.
        </p>
      </form>
    </div>
  );
}
