"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Header } from "@/components/Header";
import { useAuth } from "@/components/AuthProvider";
import { api } from "@/lib/api";

export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  const router = useRouter();
  const [health, setHealth] = useState("unknown");

  useEffect(() => {
    if (!loading && !session) router.replace("/login");
  }, [loading, session, router]);

  useEffect(() => {
    if (!session) return;
    api
      .healthReady()
      .then((h) => setHealth(h.status))
      .catch(() => setHealth("degraded"));
  }, [session]);

  if (loading || !session) {
    return <div className="login-wrap">Loading workspace…</div>;
  }

  return (
    <div className="nexus-shell">
      <Header health={health} />
      <main className="nexus-main">{children}</main>
    </div>
  );
}
