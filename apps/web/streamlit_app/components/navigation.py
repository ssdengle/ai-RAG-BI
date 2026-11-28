from __future__ import annotations

import os
import re
from pathlib import Path

import streamlit as st

from apps.web.streamlit_app.components.ui import escape, html_block
from apps.web.streamlit_app.utils.roles import visible_nav_items
from apps.web.streamlit_app.utils.session import get_api_client, get_current_role, get_current_user, logout


HOME_PAGE = "pages/01_Dashboard.py"

TAB_LABELS = {
    "Dashboard": "Home",
    "Monitoring": "Monitoring",
    "Knowledge Base": "Knowledge",
    "Retrieval": "Retrieval",
    "Question Answering": "Q&A",
    "Business Intelligence": "BI",
    "Workflow Center": "Workflows",
    "Evaluation": "Evaluation",
    "Administration": "Admin",
}


def _page_href(page: str) -> str:
    """Map Streamlit page path to URL slug, e.g. pages/01_Dashboard.py -> ./Dashboard."""
    stem = Path(page).stem
    slug = re.sub(r"^\d+_", "", stem)
    return f"./{slug}"


def _fetch_health_status() -> str:
    try:
        ready = get_api_client().health.ready()
        return ready.status
    except Exception:
        return "unknown"


def handle_logout_query() -> None:
    if st.query_params.get("logout") == "1":
        logout()
        st.query_params.clear()
        st.switch_page("app.py")


def render_sidebar_navigation(*, active_page: str | None = None) -> None:
    """Backward-compatible alias — top navigation is the primary chrome."""
    render_top_navigation(active_page=active_page)


def render_top_navigation(*, active_page: str | None = None) -> None:
    handle_logout_query()

    user = get_current_user()
    role = get_current_role()
    environment = os.getenv("APP_ENV", "development")
    health = _fetch_health_status()
    username = user.get("username", "unknown")
    items = visible_nav_items(role)
    health_tone = "ok" if health.lower() in {"ok", "healthy"} else "degraded"

    nav_links = []
    for item in items:
        label = TAB_LABELS.get(item["label"], item["label"]).upper()
        href = _page_href(item["page"])
        active = " active" if active_page == item["page"] else ""
        nav_links.append(
            f'<a class="nexus-nav-link{active}" href="{href}">{escape(label)}</a>'
        )

    html_block(
        f"""
        <div class="nexus-fixed-header">
          <div class="nexus-header-inner">
            <nav class="nexus-header-nav">
              {"".join(nav_links)}
            </nav>
            <a class="nexus-fixed-brand" href="{_page_href(HOME_PAGE)}" title="Go to home">Nexus AI</a>
            <div class="nexus-header-right">
              <span class="nexus-header-meta">{escape(username)} · {escape(role.value)}</span>
              <span class="status-dot {health_tone}"></span>
              <span class="nexus-header-meta">{escape(environment)}</span>
              <a class="nexus-header-cta" href="?logout=1">Sign out</a>
            </div>
          </div>
        </div>
        """
    )


def require_permission(permission: str) -> bool:
    from apps.web.streamlit_app.utils.roles import has_permission

    role = get_current_role()
    if has_permission(role, permission):
        return True
    st.warning("You do not have permission to access this section.")
    return False

