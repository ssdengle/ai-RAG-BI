"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { useAuth } from "@/components/AuthProvider";
import { Badge, Card, ErrorBanner, MetricCard, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import type { CompanyProfile, KnowledgeStats } from "@/lib/types";

export default function DashboardPage() {
  const { session } = useAuth();
  const [stats, setStats] = useState<KnowledgeStats | null>(null);
  const [companies, setCompanies] = useState<CompanyProfile[]>([]);
  const [health, setHealth] = useState("unknown");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      api.documentStats().catch(() => null),
      api.listCompanies().catch(() => []),
      api.healthReady().catch(() => null),
    ]).then(([s, c, h]) => {
      if (s) setStats(s);
      setCompanies(c || []);
      if (h) setHealth(h.status);
    }).catch((err) => setError(err instanceof Error ? err.message : "Failed to load dashboard"));
  }, []);

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Platform overview — documents, health, and quick actions."
      />
      {error ? <ErrorBanner message={error} /> : null}

      <div className="hero-banner">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <h2 style={{ margin: "0 0 0.35rem", fontSize: "1.4rem" }}>
              Welcome back, {session?.username}
            </h2>
            <p style={{ margin: 0, color: "var(--color-text-muted)" }}>
              Nexus AI enterprise workspace · role {session?.role}
            </p>
          </div>
          <div className="row">
            <Badge tone="info">{session?.role}</Badge>
            <Badge tone={health === "ok" || health === "healthy" ? "success" : "warning"}>
              {health}
            </Badge>
          </div>
        </div>
      </div>

      <div className="metric-grid">
        <MetricCard label="Documents" value={stats?.total_documents ?? "—"} />
        <MetricCard label="Chunks" value={stats?.total_chunks ?? "—"} />
        <MetricCard label="Indexed" value={stats?.indexed_chunks ?? "—"} />
        <MetricCard label="Companies" value={companies.length} />
      </div>

      <div className="metric-grid">
        {[
          { href: "/workspace", title: "Open workspace", desc: "Documents, search, and Q&A" },
          { href: "/agents", title: "Run agents", desc: "BI briefs and multi-agent workflows" },
          { href: "/ops", title: "Ops & health", desc: "Monitoring, evaluation, admin" },
          { href: "/dashboard", title: "Refresh overview", desc: "Platform metrics and status" },
        ].map((action) => (
          <Link key={action.href} href={action.href} style={{ textDecoration: "none" }}>
            <Card>
              <strong>{action.title}</strong>
              <p style={{ margin: "0.35rem 0 0", color: "var(--color-text-muted)", fontSize: "0.88rem" }}>
                {action.desc}
              </p>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
