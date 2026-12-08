"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useAuth } from "@/components/AuthProvider";
import { ROLE_LABELS, visibleNavItems } from "@/lib/roles";

export function Header({ health = "unknown" }: { health?: string }) {
  const { session, logout } = useAuth();
  const pathname = usePathname();
  if (!session) return null;

  const items = visibleNavItems(session.role);
  const healthTone = ["ok", "healthy"].includes(health.toLowerCase()) ? "ok" : "degraded";

  return (
    <header className="nexus-fixed-header">
      <div className="nexus-header-inner">
        <nav className="nexus-header-nav" aria-label="Primary">
          {items.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nexus-nav-link${active ? " active" : ""}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <Link href="/dashboard" className="nexus-fixed-brand" title="Go to home">
          Nexus AI
        </Link>

        <div className="nexus-header-right">
          {session.demo ? <span className="demo-pill">Demo</span> : null}
          <span className="nexus-header-meta">
            {session.username} · {ROLE_LABELS[session.role]}
          </span>
          <span className={`status-dot ${healthTone}`} />
          <button type="button" className="nexus-header-cta" onClick={logout}>
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
