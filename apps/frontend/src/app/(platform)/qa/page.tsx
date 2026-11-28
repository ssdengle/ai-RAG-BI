"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function QaRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/workspace");
  }, [router]);
  return <div className="login-wrap">Redirecting…</div>;
}
