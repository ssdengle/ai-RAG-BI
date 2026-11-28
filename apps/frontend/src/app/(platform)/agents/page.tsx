"use client";

import { FormEvent, useEffect, useState } from "react";

import { SubTabs } from "@/components/SubTabs";
import { Badge, Button, Card, ErrorBanner, Input, PageHeader, TextArea } from "@/components/ui";
import { api } from "@/lib/api";
import type { CompanyProfile, WorkflowResponse } from "@/lib/types";

type Tab = "briefs" | "workflows";

export default function AgentsPage() {
  const [tab, setTab] = useState<Tab>("briefs");
  const [error, setError] = useState("");
  const [companies, setCompanies] = useState<CompanyProfile[]>([]);

  const [topic, setTopic] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [brief, setBrief] = useState<Record<string, unknown> | null>(null);

  const [request, setRequest] = useState("");
  const [wfTopic, setWfTopic] = useState("");
  const [wfCompanyId, setWfCompanyId] = useState("");
  const [workflow, setWorkflow] = useState<WorkflowResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.listCompanies().then(setCompanies).catch((err) => setError(err.message));
  }, []);

  async function onBrief(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      setBrief((await api.executiveBrief({ topic, company_id: companyId || null })) as Record<string, unknown>);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Brief failed");
    }
  }

  async function onRun(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      setWorkflow(
        await api.runWorkflow({
          user_request: request,
          topic: wfTopic,
          company_id: wfCompanyId || null,
          max_retries: 2,
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Workflow failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Agents"
        subtitle="Business intelligence briefs and multi-agent workflows."
      />
      <SubTabs
        tabs={[
          { id: "briefs", label: "Intelligence" },
          { id: "workflows", label: "Workflows" },
        ]}
        active={tab}
        onChange={setTab}
      />
      {error ? <ErrorBanner message={error} /> : null}

      {tab === "briefs" ? (
        <>
          <div className="metric-grid" style={{ marginBottom: "1rem" }}>
            {companies.slice(0, 6).map((c) => (
              <Card key={c.company_id}>
                <strong>{c.display_name}</strong>
                <p style={{ margin: "0.35rem 0 0", color: "var(--color-text-muted)", fontSize: "0.85rem" }}>
                  {c.industry || "—"}
                </p>
              </Card>
            ))}
          </div>
          <Card>
            <form className="form-grid" onSubmit={onBrief}>
              <div>
                <label className="field-label">Executive brief topic</label>
                <TextArea rows={2} value={topic} onChange={(e) => setTopic(e.target.value)} required />
              </div>
              <div>
                <label className="field-label">Company ID (optional)</label>
                <Input value={companyId} onChange={(e) => setCompanyId(e.target.value)} />
              </div>
              <Button type="submit" variant="primary">Generate brief</Button>
            </form>
          </Card>
          {brief ? (
            <Card style={{ marginTop: "1rem" }}>
              <h3 style={{ marginTop: 0 }}>{String(brief.title || "Executive Brief")}</h3>
              <p style={{ color: "var(--color-text-muted)", lineHeight: 1.6 }}>{String(brief.summary || "")}</p>
            </Card>
          ) : null}
        </>
      ) : null}

      {tab === "workflows" ? (
        <>
          <Card>
            <form className="form-grid" onSubmit={onRun}>
              <div>
                <label className="field-label">User request</label>
                <TextArea rows={3} value={request} onChange={(e) => setRequest(e.target.value)} required />
              </div>
              <div className="form-row">
                <div>
                  <label className="field-label">Topic</label>
                  <Input value={wfTopic} onChange={(e) => setWfTopic(e.target.value)} required />
                </div>
                <div>
                  <label className="field-label">Company ID</label>
                  <Input value={wfCompanyId} onChange={(e) => setWfCompanyId(e.target.value)} />
                </div>
              </div>
              <Button type="submit" variant="primary" disabled={loading}>
                {loading ? "Running agents…" : "Run workflow"}
              </Button>
            </form>
          </Card>
          {workflow ? (
            <Card style={{ marginTop: "1rem" }}>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <strong>{workflow.topic}</strong>
                <Badge tone="info">{workflow.status}</Badge>
              </div>
              <p style={{ color: "var(--color-text-muted)" }}>{workflow.workflow_id}</p>
              <p style={{ fontSize: "0.88rem" }}>Plan: {(workflow.plan || []).join(" → ") || "—"}</p>
            </Card>
          ) : null}
        </>
      ) : null}
    </>
  );
}
