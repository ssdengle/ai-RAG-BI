from __future__ import annotations

import hashlib
import math
import re

from apps.api.app.core.config import LLMSettings
from apps.api.app.rag.embeddings import EmbeddingBatchResult, EmbeddingBatchUsage, EmbeddingProvider


_TOKEN_RE = re.compile(r"[a-z0-9_]+", re.IGNORECASE)


class LocalHashingEmbeddingProvider(EmbeddingProvider):
    """Offline embedding fallback using feature hashing (no external API)."""

    def __init__(self, settings: LLMSettings) -> None:
        self._settings = settings
        self._dimensions = settings.embedding_dimensions
        self._model = settings.embedding_model or "local-hashing-v1"

    async def embed_texts(self, texts: list[str]) -> EmbeddingBatchResult:
        vectors = [self._embed_one(text) for text in texts]
        return EmbeddingBatchResult(
            vectors=vectors,
            provider="local",
            model=self._model,
            dimensions=self._dimensions,
            usage=EmbeddingBatchUsage(prompt_tokens=None, total_cost_usd=0.0),
        )

    def _embed_one(self, text: str) -> list[float]:
        vec = [0.0] * self._dimensions
        tokens = _TOKEN_RE.findall(text.lower())
        if not tokens:
            tokens = ["empty"]
        for token in tokens:
            digest = hashlib.sha256(token.encode("utf-8")).digest()
            idx = int.from_bytes(digest[:4], "big") % self._dimensions
            sign = 1.0 if digest[4] % 2 == 0 else -1.0
            vec[idx] += sign
        norm = math.sqrt(sum(value * value for value in vec)) or 1.0
        return [value / norm for value in vec]
