from __future__ import annotations

from typing import Any, Optional

from apps.api.app.core.config import LLMSettings
from apps.api.app.core.errors import ConfigurationError, ExternalServiceError
from apps.api.app.rag.embeddings import EmbeddingBatchResult, EmbeddingBatchUsage, EmbeddingProvider


_OPENAI_EMBEDDING_PRICING_PER_1M_TOKENS = {
    "text-embedding-3-small": 0.02,
    "text-embedding-3-large": 0.13,
    "text-embedding-ada-002": 0.10,
}


def _provider_label(settings: LLMSettings) -> str:
    return settings.provider.lower().strip() or "openai"


def _resolve_base_url(settings: LLMSettings) -> Optional[str]:
    if settings.base_url:
        return settings.base_url
    if _provider_label(settings) in {"xai", "grok"}:
        return "https://api.x.ai/v1"
    return None


class OpenAIEmbeddingProvider(EmbeddingProvider):
    """OpenAI SDK client — also used for OpenAI-compatible providers (xAI/Grok)."""

    def __init__(self, settings: LLMSettings, client: Optional[Any] = None) -> None:
        if settings.api_key is None or not settings.api_key.get_secret_value():
            raise ConfigurationError(
                f"{_provider_label(settings)} embedding provider requires an API key.",
                code="llm_api_key_missing",
            )

        self._settings = settings
        self._provider = _provider_label(settings)
        self._client = client or self._build_client(settings)

    async def embed_texts(self, texts: list[str]) -> EmbeddingBatchResult:
        create_kwargs: dict[str, Any] = {
            "model": self._settings.embedding_model,
            "input": texts,
        }
        # Keep vectors aligned with pgvector column size (1536 by default).
        if self._settings.embedding_dimensions:
            create_kwargs["dimensions"] = self._settings.embedding_dimensions

        try:
            response = await self._client.embeddings.create(**create_kwargs)
        except Exception as exc:
            message, code = _llm_error_message(exc, provider=self._provider, action="embedding")
            raise ExternalServiceError(
                message,
                details=str(exc),
                code=code,
            ) from exc

        sorted_data = sorted(response.data, key=lambda item: item.index)
        vectors = [list(item.embedding) for item in sorted_data]
        usage = getattr(response, "usage", None)
        prompt_tokens = getattr(usage, "prompt_tokens", None) if usage is not None else None
        total_cost_usd = _estimate_openai_embedding_cost(
            model=self._settings.embedding_model,
            prompt_tokens=prompt_tokens,
        )

        return EmbeddingBatchResult(
            vectors=vectors,
            provider=self._provider,
            model=self._settings.embedding_model,
            dimensions=len(vectors[0]) if vectors else self._settings.embedding_dimensions,
            usage=EmbeddingBatchUsage(
                prompt_tokens=prompt_tokens,
                total_cost_usd=total_cost_usd,
            ),
        )

    @staticmethod
    def _build_client(settings: LLMSettings) -> Any:
        try:
            from openai import AsyncOpenAI
        except ImportError as exc:  # pragma: no cover - environment dependent
            raise ConfigurationError(
                "The embedding provider requires the 'openai' package.",
                code="openai_package_missing",
            ) from exc

        return AsyncOpenAI(
            api_key=settings.api_key.get_secret_value() if settings.api_key else None,
            base_url=_resolve_base_url(settings),
            timeout=settings.timeout_seconds,
        )


def _llm_error_message(exc: Exception, *, provider: str, action: str) -> tuple[str, str]:
    text = str(exc).lower()
    if "does not exist" in text or "not have access" in text or "not-found" in text:
        return (
            f"{provider} embedding model is unavailable for this account. "
            "Set LLM_EMBEDDING_PROVIDER=local (or use openai embeddings).",
            "llm_embedding_model_unavailable",
        )
    if "credit_balance_exhausted" in text or "insufficient_quota" in text or "no credits remaining" in text:
        return (
            f"{provider} has no credits remaining. Add billing credits, then retry.",
            "llm_quota_exhausted",
        )
    if "invalid_api_key" in text or "incorrect api key" in text:
        return (
            f"{provider} API key is invalid. Update LLM_API_KEY in .env and restart the API.",
            "llm_invalid_api_key",
        )
    if "connection" in text or "timeout" in text:
        return (
            f"Could not reach {provider} for {action}. Check network/DNS from the API container.",
            "llm_connection_failed",
        )
    return (f"{provider} {action} request failed.", f"llm_{action}_failed")


def _estimate_openai_embedding_cost(*, model: str, prompt_tokens: int | None) -> float | None:
    if prompt_tokens is None:
        return None

    price_per_1m_tokens = _OPENAI_EMBEDDING_PRICING_PER_1M_TOKENS.get(model)
    if price_per_1m_tokens is None:
        return None

    return round((prompt_tokens / 1_000_000) * price_per_1m_tokens, 8)
