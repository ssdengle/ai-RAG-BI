export type UserRole = "admin" | "analyst" | "reviewer" | "viewer";

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  username: string;
  role: UserRole;
  userId?: string;
  /** Local sample data. No API calls are made. */
  demo?: boolean;
}

export interface HealthReady {
  status: string;
  checks: Record<string, { status?: string } | unknown>;
}

export interface HealthLive {
  status: string;
  service: string;
  environment: string;
}

export interface KnowledgeStats {
  total_documents: number;
  total_chunks: number;
  indexed_chunks: number;
}

export interface DocumentSummary {
  document_id: string;
  filename: string;
  title?: string | null;
  company?: string | null;
  indexing_status: string;
  chunk_count: number;
  created_at: string;
}

export interface PaginatedDocuments {
  items: DocumentSummary[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface Citation {
  document_id: string;
  title?: string | null;
  chunk_id: string;
  page_number?: number | null;
  score: number;
  snippet: string;
}

export interface RetrievedChunk {
  chunk_id: string;
  document_id: string;
  document_title?: string | null;
  text: string;
  score: number;
}

export interface SearchResponse {
  mode: string;
  query: string;
  total_candidates: number;
  chunks: RetrievedChunk[];
  citations: Citation[];
}

export interface QuestionAnswerResponse {
  answer: string;
  confidence: number;
  llm_provider?: string | null;
  latency_ms?: number | null;
  citations: Citation[];
}

export interface CompanyProfile {
  company_id: string;
  name: string;
  display_name: string;
  industry?: string | null;
}

export interface ExecutiveBrief {
  title: string;
  summary: string;
  key_points: string[];
  citations: Citation[];
  confidence: number;
  human_review_recommended: boolean;
  llm_provider?: string | null;
  llm_model?: string | null;
  company_id?: string | null;
  company_name?: string | null;
  topic: string;
}

export interface WorkflowResponse {
  workflow_id: string;
  topic: string;
  status: string;
  plan?: string[];
  completed_steps?: string[];
  failed_steps?: string[];
  confidence?: number;
  human_review_required?: boolean;
  final_output?: Record<string, unknown> | null;
  errors?: string[];
}
