from __future__ import annotations

import html
from pathlib import Path

import streamlit as st


def _resolve_assets_dir() -> Path:
    """Locate CSS assets for both editable installs and packaged site-packages."""
    candidates = [
        Path(__file__).resolve().parent.parent / "assets",
        Path.cwd() / "apps" / "web" / "streamlit_app" / "assets",
        Path("/app/apps/web/streamlit_app/assets"),
    ]
    for path in candidates:
        if (path / "variables.css").is_file() and (path / "theme.css").is_file():
            return path
    return candidates[0]


def icon(name: str, *, size: str = "1.125rem") -> str:
    """Render a Material Symbols Outlined icon."""
    safe = html.escape(name)
    return f'<span class="material-symbols-outlined" style="font-size:{size}">{safe}</span>'


def load_theme() -> None:
    """Inject centralized CSS design system."""
    assets_dir = _resolve_assets_dir()
    variables = (assets_dir / "variables.css").read_text(encoding="utf-8")
    theme = (assets_dir / "theme.css").read_text(encoding="utf-8")
    st.markdown(f"<style>{variables}\n{theme}</style>", unsafe_allow_html=True)


def html_block(content: str) -> None:
    st.markdown(content, unsafe_allow_html=True)


def escape(text: str | int | float | None) -> str:
    if text is None:
        return "—"
    return html.escape(str(text))
