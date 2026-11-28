from __future__ import annotations

from typing import Optional

from apps.api.app.core.cache import CacheClient
from apps.api.app.core.config import Settings
from apps.api.app.core.errors import ConfigurationError
from apps.api.app.integrations.caching.embedding_cache import CachingEmbeddingProvider
from apps.api.app.integrations.local_embeddings import LocalHashingEmbeddingProvider
from apps.api.app.integrations.observability import TracedEmbeddingProvider
from apps.api.app.integrations.openai_embeddings import OpenAIEmbeddingProvider
from apps.api.app.rag.embeddings import EmbeddingProvider


def build_embedding_provider(
    settings: Settings,
    *,
    cache_client: Optional[CacheClient] = None,
) -> EmbeddingProvider:
    provider_name = (
        (settings.llm.embedding_provider or settings.llm.provider).lower().strip()
    )

    llm_settings = settings.llm.model_copy(update={"provider": provider_name})

    if provider_name == "local":
        provider: EmbeddingProvider = LocalHashingEmbeddingProvider(llm_settings)
    elif provider_name in {"openai", "xai", "grok"}:
        provider = OpenAIEmbeddingProvider(llm_settings)
    else:
        raise ConfigurationError(
            f"Unsupported embedding provider '{provider_name}'. Use openai, xai, grok, or local.",
            code="unsupported_embedding_provider",
        )

    if settings.telemetry.enabled:
        provider = TracedEmbeddingProvider(provider)
    if settings.cache.enabled and cache_client is not None:
        provider = CachingEmbeddingProvider(provider, cache_client, settings.cache)
    return provider
