"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function MonitoringRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/ops");
  }, [router]);
  return <div className="login-wrap">Redirecting…</div>;
}
