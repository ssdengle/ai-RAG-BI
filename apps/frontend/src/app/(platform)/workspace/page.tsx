"use client";

import { FormEvent, useEffect, useState } from "react";

import { SubTabs } from "@/components/SubTabs";
import { Badge, Button, Card, ErrorBanner, Input, PageHeader, Select, TextArea } from "@/components/ui";
import { api } from "@/lib/api";
import type { DocumentSummary, QuestionAnswerResponse, SearchResponse } from "@/lib/types";

type Tab = "documents" | "search" | "ask";

export default function WorkspacePage() {
  const [tab, setTab] = useState<Tab>("documents");
  const [error, setError] = useState("");

  // documents
  const [docs, setDocs] = useState<DocumentSummary[]>([]);
  const [search, setSearch] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // retrieval
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState("hybrid");
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [searching, setSearching] = useState(false);

  // qa
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<QuestionAnswerResponse | null>(null);
  const [asking, setAsking] = useState(false);

  async function loadDocs() {
    try {
      const params = new URLSearchParams({ page: "1", page_size: "20" });
      if (search) params.set("search", search);
      const page = await api.listDocuments(params);
      setDocs(page.items);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load documents");
    }
  }

  useEffect(() => {
    if (tab === "documents") loadDocs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  async function onUpload(e: FormEvent) {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      await api.uploadDocument(form);
      setFile(null);
      await loadDocs();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function onSearch(e: FormEvent) {
    e.preventDefault();
    setSearching(true);
    setError("");
    try {
      setResult(await api.search({ query, mode, top_k: 5, filters: {} }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setSearching(false);
    }
  }

  async function onAsk(e: FormEvent) {
    e.preventDefault();
    setAsking(true);
    setError("");
    try {
      setAnswer(await api.ask({ query: question, mode: "hybrid", top_k: 5 }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Q&A failed");
    } finally {
      setAsking(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Workspace"
        subtitle="Documents, retrieval, and grounded Q&A in one place."
      />
      <SubTabs
        tabs={[
          { id: "documents", label: "Documents" },
          { id: "search", label: "Search" },
          { id: "ask", label: "Ask" },
        ]}
        active={tab}
        onChange={setTab}
      />
      {error ? <ErrorBanner message={error} /> : null}

      {tab === "documents" ? (
        <>
          <Card className="stack" style={{ marginBottom: "1rem" }}>
            <form className="form-row" onSubmit={(e) => { e.preventDefault(); loadDocs(); }}>
              <Input placeholder="Search documents" value={search} onChange={(e) => setSearch(e.target.value)} />
              <Button type="submit" variant="primary">Filter</Button>
            </form>
            <form className="form-row" onSubmit={onUpload}>
              <Input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
              <Button type="submit" disabled={!file || uploading}>
                {uploading ? "Uploading…" : "Upload"}
              </Button>
            </form>
          </Card>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Chunks</th>
                  <th>Company</th>
                </tr>
              </thead>
              <tbody>
                {docs.map((doc) => (
                  <tr key={doc.document_id}>
                    <td>{doc.title || doc.filename}</td>
                    <td><Badge tone="info">{doc.indexing_status}</Badge></td>
                    <td>{doc.chunk_count}</td>
                    <td>{doc.company || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      {tab === "search" ? (
        <>
          <Card>
            <form className="form-grid" onSubmit={onSearch}>
              <div>
                <label className="field-label">Query</label>
                <TextArea rows={3} value={query} onChange={(e) => setQuery(e.target.value)} required />
              </div>
              <div className="form-row">
                <div>
                  <label className="field-label">Mode</label>
                  <Select value={mode} onChange={(e) => setMode(e.target.value)}>
                    <option value="hybrid">Hybrid</option>
                    <option value="semantic">Semantic</option>
                    <option value="keyword">Keyword</option>
                  </Select>
                </div>
                <div style={{ alignSelf: "end" }}>
                  <Button type="submit" variant="primary" disabled={searching}>
                    {searching ? "Searching…" : "Search"}
                  </Button>
                </div>
              </div>
            </form>
          </Card>
          {result ? (
            <div className="stack" style={{ marginTop: "1rem" }}>
              {result.chunks.map((chunk) => (
                <Card key={chunk.chunk_id}>
                  <div className="row" style={{ justifyContent: "space-between" }}>
                    <strong>{chunk.document_title || chunk.document_id}</strong>
                    <Badge tone="info">score {chunk.score.toFixed(3)}</Badge>
                  </div>
                  <p style={{ margin: "0.65rem 0 0", color: "var(--color-text-muted)" }}>{chunk.text}</p>
                </Card>
              ))}
            </div>
          ) : null}
        </>
      ) : null}

      {tab === "ask" ? (
        <>
          <Card>
            <form className="form-grid" onSubmit={onAsk}>
              <div>
                <label className="field-label">Question</label>
                <TextArea rows={3} value={question} onChange={(e) => setQuestion(e.target.value)} required />
              </div>
              <Button type="submit" variant="primary" disabled={asking}>
                {asking ? "Thinking…" : "Ask"}
              </Button>
            </form>
          </Card>
          {question ? <div className="chat-bubble user">{question}</div> : null}
          {answer ? (
            <div className="stack">
              <div className="chat-bubble assistant">{answer.answer}</div>
              <div className="row">
                <Badge tone="success">{Math.round(answer.confidence * 100)}% confidence</Badge>
                {answer.llm_provider ? <Badge tone="info">{answer.llm_provider}</Badge> : null}
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </>
  );
}
