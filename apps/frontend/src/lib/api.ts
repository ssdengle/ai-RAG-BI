import { clearSession, loadSession, saveSession, sessionFromTokens } from "./auth";
import { demoFetch, demoMetricsText, isDemoMode } from "./demo";
import type {
  CompanyProfile,
  HealthLive,
  HealthReady,
  KnowledgeStats,
  PaginatedDocuments,
  QuestionAnswerResponse,
  SearchResponse,
  TokenResponse,
  WorkflowResponse,
} from "./types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type FetchConfig = { auth?: boolean; retry?: boolean };

async function refreshAccessToken(): Promise<string | null> {
  const session = loadSession();
  if (!session?.refreshToken) return null;
  const res = await fetch(`${API_BASE}/v1/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: session.refreshToken }),
  });
  if (!res.ok) {
    clearSession();
    return null;
  }
  const tokens = (await res.json()) as TokenResponse;
  const next = sessionFromTokens(tokens);
  saveSession(next);
  return next.accessToken;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  config: FetchConfig = {},
): Promise<T> {
  if (isDemoMode()) {
    return demoFetch<T>(path, options);
  }

  const auth = config.auth ?? true;
  const retry = config.retry ?? true;
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (auth) {
    const session = loadSession();
    if (session?.accessToken) {
      headers.set("Authorization", `Bearer ${session.accessToken}`);
    }
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(
      `Cannot reach API at ${API_BASE}. Is the API running on port 8000?`,
      0,
    );
  }

  if (res.status === 401 && auth && retry) {
    const token = await refreshAccessToken();
    if (token) {
      return apiFetch<T>(path, options, { auth, retry: false });
    }
  }

  if (!res.ok) {
    let detail: unknown = res.statusText;
    try {
      const body = await res.json();
      detail = body.message || body.detail || body;
    } catch {
      /* ignore */
    }
    throw new ApiError(
      typeof detail === "string" ? detail : JSON.stringify(detail),
      res.status,
    );
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  login: (username: string, password: string) =>
    apiFetch<TokenResponse>(
      "/v1/auth/login",
      { method: "POST", body: JSON.stringify({ username, password }) },
      { auth: false },
    ),

  healthLive: () => apiFetch<HealthLive>("/v1/health/live"),
  healthReady: () => apiFetch<HealthReady>("/v1/health/ready"),

  documentStats: () => apiFetch<KnowledgeStats>("/v1/documents/stats"),
  listDocuments: (params: URLSearchParams) =>
    apiFetch<PaginatedDocuments>(`/v1/documents?${params.toString()}`),
  uploadDocument: (form: FormData) =>
    apiFetch<{ document_id: string; indexing_status?: string }>("/v1/documents", {
      method: "POST",
      body: form,
    }),
  indexDocument: (documentId: string) =>
    apiFetch(`/v1/documents/${documentId}/index`, { method: "POST" }),
  reindexDocument: (documentId: string) =>
    apiFetch(`/v1/documents/${documentId}/reindex`, { method: "POST" }),

  search: (payload: Record<string, unknown>) =>
    apiFetch<SearchResponse>("/v1/retrieval/search", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  ask: (payload: Record<string, unknown>) =>
    apiFetch<QuestionAnswerResponse>("/v1/qa/ask", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listCompanies: () => apiFetch<CompanyProfile[]>("/v1/bi/companies"),
  createCompany: (payload: Record<string, unknown>) =>
    apiFetch<CompanyProfile>("/v1/bi/companies", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  executiveBrief: (payload: Record<string, unknown>) =>
    apiFetch("/v1/bi/briefs/executive", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  summarizeRisks: (companyId: string) =>
    apiFetch(`/v1/bi/companies/${companyId}/risks/summarize`, {
      method: "POST",
      body: "{}",
    }),
  summarizeTrends: (payload: Record<string, unknown>) =>
    apiFetch("/v1/bi/trends/summarize", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  runWorkflow: (payload: Record<string, unknown>) =>
    apiFetch<WorkflowResponse>("/v1/workflows/run", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getWorkflow: (id: string) => apiFetch<WorkflowResponse>(`/v1/workflows/${id}`),
  getWorkflowTrace: (id: string) => apiFetch(`/v1/workflows/${id}/trace`),

  listDatasets: () => apiFetch("/v1/evaluation/datasets"),
  runEvaluation: (datasetId: string) =>
    apiFetch(`/v1/evaluation/datasets/${datasetId}/runs`, {
      method: "POST",
      body: "{}",
    }),
  getEvaluationReport: (runId: string) => apiFetch(`/v1/evaluation/runs/${runId}/report`),

  metricsText: async () => {
    if (isDemoMode()) return demoMetricsText();
    const session = loadSession();
    const res = await fetch(`${API_BASE}/metrics`, {
      headers: session?.accessToken
        ? { Authorization: `Bearer ${session.accessToken}` }
        : undefined,
    });
    if (!res.ok) throw new ApiError("Failed to load metrics", res.status);
    return res.text();
  },
};
