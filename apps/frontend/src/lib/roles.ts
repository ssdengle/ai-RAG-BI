import type { UserRole } from "./types";

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Administrator",
  analyst: "Analyst",
  reviewer: "Reviewer",
  viewer: "Viewer",
};

export const PERMISSIONS: Record<UserRole, Set<string>> = {
  admin: new Set([
    "documents.read",
    "documents.write",
    "retrieval.read",
    "qa.read",
    "bi.read",
    "bi.write",
    "workflows.read",
    "workflows.run",
    "workflows.manage",
    "evaluation.read",
    "evaluation.run",
    "evaluation.manage",
    "monitoring.read",
    "admin.read",
    "admin.write",
  ]),
  analyst: new Set([
    "documents.read",
    "documents.write",
    "retrieval.read",
    "qa.read",
    "bi.read",
    "bi.write",
    "workflows.read",
    "workflows.run",
    "evaluation.read",
    "evaluation.run",
    "evaluation.manage",
    "monitoring.read",
  ]),
  reviewer: new Set([
    "documents.read",
    "retrieval.read",
    "qa.read",
    "bi.read",
    "workflows.read",
    "workflows.manage",
    "evaluation.read",
    "monitoring.read",
  ]),
  viewer: new Set([
    "documents.read",
    "retrieval.read",
    "qa.read",
    "bi.read",
    "workflows.read",
    "evaluation.read",
    "monitoring.read",
  ]),
};

export interface NavItem {
  label: string;
  href: string;
  permission?: string;
}

/** Short top-level nav — detail lives in page sub-tabs */
export const NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/dashboard" },
  { label: "Workspace", href: "/workspace", permission: "documents.read" },
  { label: "Agents", href: "/agents", permission: "bi.read" },
  { label: "Ops", href: "/ops", permission: "monitoring.read" },
];

export function hasPermission(role: UserRole, permission?: string): boolean {
  if (!permission) return true;
  if (role === "admin") return true;
  return PERMISSIONS[role]?.has(permission) ?? false;
}

export function visibleNavItems(role: UserRole): NavItem[] {
  return NAV_ITEMS.filter((item) => hasPermission(role, item.permission));
}
