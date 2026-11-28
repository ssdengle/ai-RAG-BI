"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function RetrievalRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/workspace");
  }, [router]);
  return <div className="login-wrap">Redirecting…</div>;
}
