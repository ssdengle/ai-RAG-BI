import { loadSession } from "./auth";
import type {
  CompanyProfile,
  DocumentSummary,
  ExecutiveBrief,
  QuestionAnswerResponse,
  SearchResponse,
  WorkflowResponse,
} from "./types";

const SALES_SNIPPET =
  "Net sales (millions): iPhone $201,183, Mac $29,984, iPad $26,694, Wearables, Home and Accessories $37,005, Services $96,169. " +
  "By geography: Americas $178,353, Europe $101,328, Greater China $66,952, Japan $25,052, Rest of Asia Pacific $29,615.";

const CITATIONS = [
  {
    document_id: "doc-aapl-10k",
    title: "Apple Inc. Form 10-K",
    chunk_id: "chunk-aapl-sales",
    page_number: 24,
    score: 0.91,
    snippet: SALES_SNIPPET,
  },
  {
    document_id: "doc-aapl-risk",
    title: "Apple risk factors excerpt",
    chunk_id: "chunk-aapl-risk",
    page_number: 8,
    score: 0.84,
    snippet:
      "The Company faces supply-chain concentration, regulatory scrutiny in Greater China, and margin pressure in Services as competition in cloud and advertising intensifies.",
  },
];

let documents: DocumentSummary[] = [
  {
    document_id: "doc-aapl-10k",
    filename: "apple-10k-2025.pdf",
    title: "Apple Inc. Form 10-K",
    company: "Apple",
    indexing_status: "indexed",
    chunk_count: 186,
    created_at: "2025-11-02T14:10:00Z",
  },
  {
    document_id: "doc-msft-10k",
    filename: "microsoft-10k-2025.pdf",
    title: "Microsoft FY2025 Form 10-K",
    company: "Microsoft",
    indexing_status: "indexed",
    chunk_count: 142,
    created_at: "2025-10-18T09:40:00Z",
  },
  {
    document_id: "doc-amzn-10k",
    filename: "amazon-10k-2025.pdf",
    title: "Amazon.com Form 10-K",
    company: "Amazon",
    indexing_status: "indexed",
    chunk_count: 210,
    created_at: "2025-10-04T16:22:00Z",
  },
  {
    document_id: "doc-nvda-brief",
    filename: "nvidia-datacenter-brief.pdf",
    title: "NVIDIA data center demand brief",
    company: "NVIDIA",
    indexing_status: "indexed",
    chunk_count: 48,
    created_at: "2025-12-01T11:05:00Z",
  },
  {
    document_id: "doc-aapl-risk",
    filename: "apple-risk-factors.pdf",
    title: "Apple risk factors excerpt",
    company: "Apple",
    indexing_status: "pending",
    chunk_count: 0,
    created_at: "2025-12-06T18:30:00Z",
  },
];

let companies: CompanyProfile[] = [
  { company_id: "co-apple", name: "apple", display_name: "Apple", industry: "Consumer technology" },
  { company_id: "co-microsoft", name: "microsoft", display_name: "Microsoft", industry: "Software & cloud" },
  { company_id: "co-amazon", name: "amazon", display_name: "Amazon", industry: "Retail & cloud" },
  { company_id: "co-nvidia", name: "nvidia", display_name: "NVIDIA", industry: "Semiconductors" },
  { company_id: "co-alphabet", name: "alphabet", display_name: "Alphabet", industry: "Advertising & cloud" },
];

const DATASETS = [
  { dataset_id: "ds-qa-grounded", name: "Grounded Q&A benchmark", target_type: "grounded_qa", case_count: 24 },
  { dataset_id: "ds-retrieval", name: "Hybrid retrieval benchmark", target_type: "retrieval", case_count: 40 },
  { dataset_id: "ds-workflow", name: "Workflow agent benchmark", target_type: "workflow", case_count: 12 },
];

export function isDemoMode(): boolean {
  return loadSession()?.demo === true;
}

export function demoSession() {
  return {
    accessToken: "demo",
    refreshToken: "demo",
    username: "demo",
    role: "admin" as const,
    userId: "demo-user",
    demo: true,
  };
}

function readJson(options: RequestInit): Record<string, unknown> {
  if (typeof options.body !== "string") return {};
  try {
    return JSON.parse(options.body) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function companyName(companyId: string): string | null {
  return companies.find((c) => c.company_id === companyId)?.display_name ?? null;
}

function searchResponse(query: string, mode: string): SearchResponse {
  const chunks = [
    {
      chunk_id: "chunk-aapl-sales",
      document_id: "doc-aapl-10k",
      document_title: "Apple Inc. Form 10-K",
      text: SALES_SNIPPET,
      score: 0.912,
    },
    {
      chunk_id: "chunk-aapl-risk",
      document_id: "doc-aapl-risk",
      document_title: "Apple risk factors excerpt",
      text: "Supply-chain concentration and Greater China regulatory exposure remain the primary near-term risks. Services growth is slowing as advertising and cloud competition increases.",
      score: 0.846,
    },
    {
      chunk_id: "chunk-msft-cloud",
      document_id: "doc-msft-10k",
      document_title: "Microsoft FY2025 Form 10-K",
      text: "Intelligent Cloud revenue grew on Azure consumption. Commercial remaining performance obligation expanded, led by longer-duration Microsoft 365 and Azure contracts.",
      score: 0.771,
    },
  ];
  return {
    mode: mode || "hybrid",
    query,
    total_candidates: 128,
    chunks,
    citations: CITATIONS,
  };
}

function answerFor(question: string): QuestionAnswerResponse {
  const q = question.trim();
  const lower = q.toLowerCase();
  let answer =
    "Demo answer grounded in the sample knowledge base. Apple's latest filing shows product mix still led by iPhone, with Services as the second-largest contributor. " +
    SALES_SNIPPET +
    " Microsoft's cloud backlog and NVIDIA's data-center demand are the main competitive counters in this sample set.";

  if (/risk|threat|regulat/.test(lower)) {
    answer =
      "The main risks called out in the sample filings are supply-chain concentration, regulatory exposure in Greater China, and slower Services growth as cloud and advertising competition rises. " +
      SALES_SNIPPET;
  } else if (/microsoft|azure|cloud/.test(lower)) {
    answer =
      "Microsoft's sample 10-K highlights Intelligent Cloud growth from Azure consumption and a larger commercial remaining performance obligation. " +
      SALES_SNIPPET;
  }

  return {
    answer,
    confidence: 0.86,
    llm_provider: "demo",
    latency_ms: 420,
    citations: CITATIONS,
  };
}

function briefFor(topic: string, companyId: string): ExecutiveBrief {
  const name = companyName(companyId) || "the peer set";
  return {
    title: topic ? `Executive brief: ${topic}` : `Executive brief: ${name}`,
    summary:
      `${name} remains positioned around high-margin software and devices in this sample corpus. ` +
      "iPhone still anchors product revenue, Services is the profit mix lever, and cloud peers (Microsoft, Amazon, Alphabet) are taking incremental enterprise spend. " +
      SALES_SNIPPET,
    key_points: [
      "iPhone remains the largest product line; Services is the second contributor.",
      "Geographic concentration in the Americas is offset by Europe and Greater China.",
      "Primary watch items: supply chain, China regulation, and cloud competition.",
    ],
    citations: CITATIONS,
    confidence: 0.82,
    human_review_recommended: false,
    llm_provider: "demo",
    llm_model: "demo-brief",
    company_id: companyId || null,
    company_name: companyName(companyId),
    topic: topic || "competitive position",
  };
}

function workflowFor(topic: string, request: string): WorkflowResponse {
  const label = topic || request || "Competitive brief";
  return {
    workflow_id: "wf-demo-1042",
    topic: label,
    status: "completed",
    plan: ["retrieve_context", "analyze_risks", "draft_brief", "cite_sources", "quality_check"],
    completed_steps: ["retrieve_context", "analyze_risks", "draft_brief", "cite_sources", "quality_check"],
    failed_steps: [],
    confidence: 0.84,
    human_review_required: false,
    final_output: {
      title: label,
      summary:
        "Agents retrieved the sample 10-K chunks, compared product and regional mix, and drafted a brief. " +
        SALES_SNIPPET,
      key_points: [
        "Retrieved 3 supporting chunks from the sample knowledge base.",
        "Risk pass flagged Greater China exposure and Services competition.",
        "Quality check passed with no unsupported claims.",
      ],
    },
    errors: [],
  };
}

const METRICS = `# HELP nexus_http_requests_total Total HTTP requests
# TYPE nexus_http_requests_total counter
nexus_http_requests_total{method="GET",path="/v1/health/ready",status="200"} 1482
nexus_http_requests_total{method="POST",path="/v1/qa/ask",status="200"} 326
nexus_http_requests_total{method="POST",path="/v1/retrieval/search",status="200"} 511
# HELP nexus_qa_latency_ms Question answering latency
# TYPE nexus_qa_latency_ms histogram
nexus_qa_latency_ms_bucket{le="250"} 40
nexus_qa_latency_ms_bucket{le="500"} 210
nexus_qa_latency_ms_bucket{le="1000"} 300
nexus_qa_latency_ms_bucket{le="+Inf"} 326
nexus_qa_latency_ms_sum 141200
nexus_qa_latency_ms_count 326
# HELP nexus_indexed_chunks Indexed chunks in the knowledge base
# TYPE nexus_indexed_chunks gauge
nexus_indexed_chunks 586
`;

export async function demoFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, 280));

  const method = (options.method || "GET").toUpperCase();
  const url = new URL(path, "http://demo.local");
  const pathname = url.pathname.replace(/\/$/, "") || "/";
  const body = readJson(options);

  if (method === "GET" && pathname === "/v1/health/live") {
    return { status: "ok", service: "nexus-api", environment: "demo" } as T;
  }
  if (method === "GET" && pathname === "/v1/health/ready") {
    return {
      status: "ok",
      checks: {
        postgresql: { status: "ok" },
        redis: { status: "ok" },
        embeddings: { status: "ok" },
      },
    } as T;
  }
  if (method === "GET" && pathname === "/v1/documents/stats") {
    const indexed = documents.filter((d) => d.indexing_status === "indexed");
    return {
      total_documents: documents.length,
      total_chunks: documents.reduce((sum, d) => sum + d.chunk_count, 0),
      indexed_chunks: indexed.reduce((sum, d) => sum + d.chunk_count, 0),
    } as T;
  }
  if (method === "GET" && pathname === "/v1/documents") {
    const q = (url.searchParams.get("search") || "").toLowerCase();
    const items = documents.filter((d) => {
      if (!q) return true;
      return [d.title, d.filename, d.company].some((value) => (value || "").toLowerCase().includes(q));
    });
    return {
      items,
      total: items.length,
      page: 1,
      page_size: 20,
      total_pages: 1,
    } as T;
  }
  if (method === "POST" && pathname === "/v1/documents") {
    const form = options.body instanceof FormData ? options.body : null;
    const file = form?.get("file");
    const filename = file instanceof File ? file.name : "uploaded-document.pdf";
    const created: DocumentSummary = {
      document_id: `doc-upload-${Date.now()}`,
      filename,
      title: filename.replace(/\.[^.]+$/, ""),
      company: null,
      indexing_status: "uploaded",
      chunk_count: 0,
      created_at: new Date().toISOString(),
    };
    documents = [created, ...documents];
    return { document_id: created.document_id, indexing_status: created.indexing_status } as T;
  }

  const indexMatch = pathname.match(/^\/v1\/documents\/([^/]+)\/(index|reindex)$/);
  if (method === "POST" && indexMatch) {
    const documentId = decodeURIComponent(indexMatch[1]);
    documents = documents.map((doc) =>
      doc.document_id === documentId
        ? {
            ...doc,
            indexing_status: "indexed",
            chunk_count: doc.chunk_count || 12,
          }
        : doc,
    );
    return { document_id: documentId, indexing_status: "indexed" } as T;
  }

  if (method === "POST" && pathname === "/v1/retrieval/search") {
    return searchResponse(String(body.query || ""), String(body.mode || "hybrid")) as T;
  }
  if (method === "POST" && pathname === "/v1/qa/ask") {
    return answerFor(String(body.query || "")) as T;
  }
  if (method === "GET" && pathname === "/v1/bi/companies") {
    return companies as T;
  }
  if (method === "POST" && pathname === "/v1/bi/companies") {
    const created: CompanyProfile = {
      company_id: `co-${Date.now()}`,
      name: String(body.name || "new-company"),
      display_name: String(body.display_name || body.name || "New company"),
      industry: body.industry ? String(body.industry) : null,
    };
    companies = [...companies, created];
    return created as T;
  }
  if (method === "POST" && pathname === "/v1/bi/briefs/executive") {
    return briefFor(String(body.topic || ""), String(body.company_id || "")) as T;
  }
  if (method === "POST" && /\/v1\/bi\/companies\/[^/]+\/risks\/summarize$/.test(pathname)) {
    return {
      summary: "Sample risk summary: supply-chain concentration, regional regulation, and competitive pressure in cloud and services.",
      confidence: 0.8,
    } as T;
  }
  if (method === "POST" && pathname === "/v1/bi/trends/summarize") {
    return {
      summary: "Sample trend: device revenue is stable while Services and cloud attach continue to take a larger share of profit.",
      confidence: 0.79,
    } as T;
  }
  if (method === "POST" && pathname === "/v1/workflows/run") {
    return workflowFor(String(body.topic || ""), String(body.user_request || "")) as T;
  }
  if (method === "GET" && pathname.startsWith("/v1/workflows/") && pathname.endsWith("/trace")) {
    return {
      workflow_id: pathname.split("/")[3],
      events: [
        { step: "retrieve_context", status: "completed" },
        { step: "analyze_risks", status: "completed" },
        { step: "draft_brief", status: "completed" },
      ],
    } as T;
  }
  if (method === "GET" && pathname.startsWith("/v1/workflows/")) {
    return workflowFor("Saved workflow", "") as T;
  }
  if (method === "GET" && pathname === "/v1/evaluation/datasets") {
    return DATASETS as T;
  }
  const runMatch = pathname.match(/^\/v1\/evaluation\/datasets\/([^/]+)\/runs$/);
  if (method === "POST" && runMatch) {
    return {
      run_id: `run-${runMatch[1]}`,
      dataset_id: runMatch[1],
      status: "completed",
    } as T;
  }
  if (method === "GET" && /^\/v1\/evaluation\/runs\/[^/]+\/report$/.test(pathname)) {
    const runId = pathname.split("/")[4];
    return {
      run_id: runId,
      status: "completed",
      scores: {
        faithfulness: 0.91,
        answer_relevance: 0.88,
        context_precision: 0.84,
        context_recall: 0.79,
      },
      cases: 24,
      passed: 21,
      notes: "Demo evaluation report. Scores are sample values from the local benchmark.",
    } as T;
  }

  return {} as T;
}

export function demoMetricsText(): string {
  return METRICS;
}
