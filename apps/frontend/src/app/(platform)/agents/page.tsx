"use client";

import { FormEvent, useEffect, useState } from "react";

import { InsightBoard } from "@/components/InsightBoard";
import { SubTabs } from "@/components/SubTabs";
import { Badge, Button, Card, ErrorBanner, Input, PageHeader, TextArea } from "@/components/ui";
import { api } from "@/lib/api";
import type { CompanyProfile, ExecutiveBrief, WorkflowResponse } from "@/lib/types";

type Tab = "briefs" | "workflows";

export default function AgentsPage() {
  const [tab, setTab] = useState<Tab>("briefs");
  const [error, setError] = useState("");
  const [companies, setCompanies] = useState<CompanyProfile[]>([]);

  const [topic, setTopic] = useState("Competitive position versus cloud peers");
  const [companyId, setCompanyId] = useState("co-apple");
  const [brief, setBrief] = useState<ExecutiveBrief | null>(null);
  const [briefLoading, setBriefLoading] = useState(false);

  const [request, setRequest] = useState(
    "Compare Apple product mix to cloud peers and flag risks.",
  );
  const [wfTopic, setWfTopic] = useState("Apple competitive brief");
  const [wfCompanyId, setWfCompanyId] = useState("co-apple");
  const [workflow, setWorkflow] = useState<WorkflowResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.listCompanies().then(setCompanies).catch((err) => setError(err.message));
  }, []);

  async function onBrief(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBriefLoading(true);
    try {
      setBrief((await api.executiveBrief({ topic, company_id: companyId || null })) as ExecutiveBrief);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Brief failed");
    } finally {
      setBriefLoading(false);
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
              <Button type="submit" variant="primary" disabled={briefLoading}>
                {briefLoading ? "Generating…" : "Generate brief"}
              </Button>
            </form>
          </Card>
          {brief ? (
            <div style={{ marginTop: "1rem" }}>
              <InsightBoard
                title={brief.title || "Executive Brief"}
                body={brief.summary || ""}
                keyPoints={brief.key_points || []}
                citations={brief.citations || []}
                confidence={brief.confidence}
                humanReview={brief.human_review_recommended}
                provider={brief.llm_provider}
                model={brief.llm_model}
              />
            </div>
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
          {workflow ? <WorkflowBoard workflow={workflow} /> : null}
        </>
      ) : null}
    </>
  );
}

function WorkflowBoard({ workflow }: { workflow: WorkflowResponse }) {
  const plan = workflow.plan || [];
  const completed = new Set(workflow.completed_steps || []);
  const failed = new Set(workflow.failed_steps || []);
  const output = workflow.final_output || {};
  const summary = typeof output.summary === "string" ? output.summary : "";
  const title = typeof output.title === "string" ? output.title : workflow.topic;

  return (
    <div className="stack" style={{ marginTop: "1rem" }}>
      <Card>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <strong>{workflow.topic}</strong>
          <div className="row">
            <Badge tone="info">{workflow.status}</Badge>
            {typeof workflow.confidence === "number" ? (
              <Badge tone={workflow.confidence >= 0.75 ? "success" : "warning"}>
                {Math.round(workflow.confidence * 100)}%
              </Badge>
            ) : null}
            {workflow.human_review_required ? <Badge tone="warning">human review</Badge> : null}
          </div>
        </div>
        <p style={{ color: "var(--color-text-muted)", margin: "0.5rem 0 1rem", fontSize: "0.85rem" }}>
          {workflow.workflow_id}
        </p>
        <ol className="workflow-steps">
          {plan.map((step) => {
            const state = failed.has(step) ? "failed" : completed.has(step) ? "done" : "pending";
            return (
              <li key={step} className={`workflow-step ${state}`}>
                <span className="workflow-step-dot" />
                <span>{step.replaceAll("_", " ")}</span>
                <Badge tone={state === "done" ? "success" : state === "failed" ? "danger" : "info"}>
                  {state}
                </Badge>
              </li>
            );
          })}
        </ol>
      </Card>

      {summary ? (
        <InsightBoard
          title={title}
          body={summary}
          keyPoints={Array.isArray(output.key_points) ? (output.key_points as string[]) : []}
          confidence={typeof workflow.confidence === "number" ? workflow.confidence : undefined}
          humanReview={workflow.human_review_required}
        />
      ) : null}

      {workflow.errors && workflow.errors.length > 0 ? (
        <Card>
          <h4 className="insight-section-heading">Errors</h4>
          <ul className="insight-list">
            {workflow.errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
