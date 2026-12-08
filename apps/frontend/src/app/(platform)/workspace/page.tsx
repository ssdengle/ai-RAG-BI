"use client";

import { FormEvent, useEffect, useState } from "react";

import { InsightBoard } from "@/components/InsightBoard";
import { SimpleChart } from "@/components/SimpleChart";
import { SubTabs } from "@/components/SubTabs";
import { Badge, Button, Card, ErrorBanner, Input, PageHeader, Select, TextArea } from "@/components/ui";
import { api } from "@/lib/api";
import { extractChartSlices, pickChartFamily, wantsChart, type ChartSlice } from "@/lib/chartData";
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
  const [indexingId, setIndexingId] = useState<string | null>(null);

  // retrieval
  const [query, setQuery] = useState("Apple net sales by product and region");
  const [mode, setMode] = useState("hybrid");
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [searching, setSearching] = useState(false);

  // qa
  const [question, setQuestion] = useState(
    "Apple net sales by product category with a pie chart",
  );
  const [answer, setAnswer] = useState<QuestionAnswerResponse | null>(null);
  const [chartSlices, setChartSlices] = useState<ChartSlice[]>([]);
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
      const uploaded = await api.uploadDocument(form);
      setFile(null);
      if (uploaded.document_id) {
        setIndexingId(uploaded.document_id);
        await api.indexDocument(uploaded.document_id);
      }
      await loadDocs();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      setIndexingId(null);
    }
  }

  async function onIndex(documentId: string, reindex = false) {
    setIndexingId(documentId);
    setError("");
    try {
      if (reindex) await api.reindexDocument(documentId);
      else await api.indexDocument(documentId);
      await loadDocs();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Indexing failed");
    } finally {
      setIndexingId(null);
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
    setChartSlices([]);
    try {
      const qa = await api.ask({ query: question, mode: "hybrid", top_k: 8 });
      setAnswer(qa);

      if (wantsChart(question)) {
        const search = await api.search({
          query: `${question} net sales by category product segment region`,
          mode: "hybrid",
          top_k: 8,
          filters: {},
        });
        const texts = [
          qa.answer,
          ...(qa.citations || []).map((c) => c.snippet),
          ...(search.chunks || []).map((c) => c.text),
        ];
        setChartSlices(pickChartFamily(extractChartSlices(texts), question));
      }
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
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {docs.map((doc) => (
                  <tr key={doc.document_id}>
                    <td>{doc.title || doc.filename}</td>
                    <td>
                      <Badge tone={doc.indexing_status === "indexed" ? "success" : "info"}>
                        {doc.indexing_status}
                      </Badge>
                    </td>
                    <td>{doc.chunk_count}</td>
                    <td>{doc.company || "—"}</td>
                    <td>
                      <Button
                        type="button"
                        disabled={indexingId === doc.document_id}
                        onClick={() =>
                          onIndex(doc.document_id, doc.indexing_status === "indexed")
                        }
                      >
                        {indexingId === doc.document_id
                          ? "Indexing…"
                          : doc.indexing_status === "indexed"
                            ? "Reindex"
                            : "Index"}
                      </Button>
                    </td>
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
              <InsightBoard
                title="Answer"
                body={answer.answer}
                citations={answer.citations || []}
                confidence={answer.confidence}
                provider={answer.llm_provider}
              />
              {chartSlices.length > 0 ? (
                <SimpleChart title="Breakdown" slices={chartSlices} unit="$" />
              ) : wantsChart(question) ? (
                <Card>
                  <p style={{ margin: 0, color: "var(--color-text-muted)" }}>
                    No numeric category/region breakdown found in retrieved chunks for a chart.
                    Try: “Apple net sales by product category with a pie chart”.
                  </p>
                </Card>
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}
    </>
  );
}
