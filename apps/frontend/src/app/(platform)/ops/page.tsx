"use client";

import { useEffect, useState } from "react";

import { useAuth } from "@/components/AuthProvider";
import { SubTabs } from "@/components/SubTabs";
import { Badge, Button, Card, ErrorBanner, Input, MetricCard, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { hasPermission, PERMISSIONS, ROLE_LABELS } from "@/lib/roles";
import type { HealthLive, HealthReady } from "@/lib/types";

type Tab = "health" | "evaluation" | "admin";

export default function OpsPage() {
  const { session } = useAuth();
  const role = session?.role || "viewer";
  const showAdmin = hasPermission(role, "admin.read");

  const tabs = [
    { id: "health" as const, label: "Health" },
    { id: "evaluation" as const, label: "Evaluation" },
    ...(showAdmin ? [{ id: "admin" as const, label: "Admin" }] : []),
  ];

  const [tab, setTab] = useState<Tab>("health");
  const [error, setError] = useState("");

  const [live, setLive] = useState<HealthLive | null>(null);
  const [ready, setReady] = useState<HealthReady | null>(null);
  const [metricsPreview, setMetricsPreview] = useState("");

  const [datasets, setDatasets] = useState<Array<Record<string, unknown>>>([]);
  const [datasetId, setDatasetId] = useState("");
  const [runId, setRunId] = useState("");
  const [report, setReport] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    if (tab !== "health") return;
    Promise.all([api.healthLive(), api.healthReady(), api.metricsText().catch(() => "")])
      .then(([l, r, m]) => {
        setLive(l);
        setReady(r);
        setMetricsPreview(m.slice(0, 2000));
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Health failed"));
  }, [tab]);

  useEffect(() => {
    if (tab !== "evaluation") return;
    api
      .listDatasets()
      .then((data) => setDatasets(data as Array<Record<string, unknown>>))
      .catch((err) => setError(err.message));
  }, [tab]);

  const db = (ready?.checks?.postgresql as { status?: string } | undefined)?.status || "unknown";
  const redis = (ready?.checks?.redis as { status?: string } | undefined)?.status || "unknown";
  const perms = Array.from(PERMISSIONS[role] || []).sort();

  return (
    <>
      <PageHeader title="Ops" subtitle="Health, evaluation, and administration." />
      <SubTabs tabs={tabs} active={tab} onChange={setTab} />
      {error ? <ErrorBanner message={error} /> : null}

      {tab === "health" ? (
        <>
          <div className="metric-grid">
            <MetricCard label="Overall" value={ready?.status || "—"} />
            <MetricCard label="API" value={live?.status || "—"} />
            <MetricCard label="Database" value={db} />
            <MetricCard label="Redis" value={redis} />
          </div>
          <Card>
            <strong>Prometheus preview</strong>
            <pre style={{ overflow: "auto", maxHeight: 320, color: "var(--color-text-muted)", fontSize: "0.78rem" }}>
              {metricsPreview || "No metrics available."}
            </pre>
          </Card>
        </>
      ) : null}

      {tab === "evaluation" ? (
        <Card className="stack">
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>ID</th>
                </tr>
              </thead>
              <tbody>
                {datasets.map((d) => (
                  <tr key={String(d.dataset_id)}>
                    <td>{String(d.name)}</td>
                    <td>{String(d.dataset_id)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="form-row">
            <Input placeholder="Dataset ID" value={datasetId} onChange={(e) => setDatasetId(e.target.value)} />
            <Button
              variant="primary"
              disabled={!datasetId}
              onClick={async () => {
                try {
                  const run = (await api.runEvaluation(datasetId)) as Record<string, unknown>;
                  setRunId(String(run.run_id || ""));
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Run failed");
                }
              }}
            >
              Run evaluation
            </Button>
          </div>
          <div className="form-row">
            <Input placeholder="Run ID" value={runId} onChange={(e) => setRunId(e.target.value)} />
            <Button
              disabled={!runId}
              onClick={async () => {
                try {
                  setReport((await api.getEvaluationReport(runId)) as Record<string, unknown>);
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Report failed");
                }
              }}
            >
              Load report
            </Button>
          </div>
          {report ? (
            <pre style={{ overflow: "auto", fontSize: "0.82rem", color: "var(--color-text-muted)" }}>
              {JSON.stringify(report, null, 2)}
            </pre>
          ) : null}
        </Card>
      ) : null}

      {tab === "admin" ? (
        <div className="stack">
          <Card>
            <strong>Signed in</strong>
            <p style={{ color: "var(--color-text-muted)" }}>
              {session?.username} · {ROLE_LABELS[role]}
            </p>
          </Card>
          <Card>
            <strong>Permissions</strong>
            <div className="row" style={{ marginTop: "0.75rem" }}>
              {perms.map((p) => (
                <Badge key={p} tone="info">{p}</Badge>
              ))}
            </div>
          </Card>
          <Card>
            <strong>API</strong>
            <p style={{ color: "var(--color-text-muted)" }}>
              {session?.demo
                ? "Demo mode — sample data, API not required"
                : process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"}
            </p>
          </Card>
        </div>
      ) : null}
    </>
  );
}
