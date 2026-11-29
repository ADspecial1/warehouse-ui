import type { Page } from "@playwright/test";

export type Role = "ADMIN" | "AUDITOR" | "TECHNICIAN";

// UI base URL (for contexts created outside the default fixture).
export const UI_BASE =
  process.env.UI_BASE_URL || process.env.BASE_URL || "http://127.0.0.1:5173";

// API base URL: same fallback chain as the app, trailing slash stripped.
export const API_BASE = (
  process.env.VITE_API_BASE_URL ||
  process.env.API_BASE_URL ||
  process.env.REACT_APP_API_BASE_URL ||
  "http://127.0.0.1:8000"
).replace(/\/+$/, "");

function requireCreds(role: Role): { username: string; password: string } {
  const username = process.env[`EVAL_${role}_USERNAME`];
  const password = process.env[`EVAL_${role}_PASSWORD`];
  if (!username || !password) {
    throw new Error(
      `Missing credentials: set EVAL_${role}_USERNAME and EVAL_${role}_PASSWORD. ` +
        `Credentials must come from the environment and are never hardcoded.`,
    );
  }
  return { username, password };
}

// Resolved once at module load — a missing var throws a clear error at test start.
export const CREDENTIALS: Record<Role, { username: string; password: string }> = {
  ADMIN: requireCreds("ADMIN"),
  AUDITOR: requireCreds("AUDITOR"),
  TECHNICIAN: requireCreds("TECHNICIAN"),
};

/** Unique suffix so pallet numbers / barcodes never collide across runs. */
export function uniq(prefix = ""): string {
  return `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
}

/** Log in through the UI and wait for the map to be ready. */
export async function loginAs(page: Page, role: Role): Promise<void> {
  const { username, password } = CREDENTIALS[role];
  await page.goto("/login");
  await page.getByTestId("login-username").fill(username);
  await page.getByTestId("login-password").fill(password);
  await page.getByTestId("login-submit").click();
  await page.waitForURL((url) => url.pathname === "/", { timeout: 15000 });
  await page.getByTestId("cell-A1").waitFor({ timeout: 15000 });
}

// ---- Direct API helpers (for setup, assertions and cleanup) ----

interface ApiLocation {
  code: string;
  is_occupied: boolean;
  is_transfer_point: boolean;
}

async function apiToken(role: Role): Promise<string> {
  const { username, password } = CREDENTIALS[role];
  const res = await fetch(`${API_BASE}/api/auth/login/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) throw new Error(`API login failed for ${role}: ${res.status}`);
  return (await res.json()).token as string;
}

async function apiGet<T>(path: string, token: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { Authorization: `Token ${token}` },
  });
  if (!res.ok) throw new Error(`GET ${path} failed: ${res.status}`);
  return (await res.json()) as T;
}

export const apiHelpers = {
  token: apiToken,

  locations: (token: string) => apiGet<ApiLocation[]>("/api/locations/", token),

  async freeLocations(token: string): Promise<string[]> {
    const locs = await apiHelpers.locations(token);
    return locs.filter((l) => !l.is_occupied && !l.is_transfer_point).map((l) => l.code);
  },

  async occupiedCount(token: string): Promise<number> {
    const locs = await apiHelpers.locations(token);
    return locs.filter((l) => l.is_occupied).length;
  },

  async load(
    token: string,
    body: {
      pallet_number: string;
      barcode: string;
      item_name: string;
      quantity: number;
      location_code: string;
    },
  ): Promise<Response> {
    return fetch(`${API_BASE}/api/operations/load/`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Token ${token}` },
      body: JSON.stringify(body),
    });
  },

  async unload(token: string, locationCode: string): Promise<Response> {
    return fetch(`${API_BASE}/api/operations/unload/`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Token ${token}` },
      body: JSON.stringify({ location_code: locationCode }),
    });
  },

  /** Best-effort unload of any leftover stock at these codes (used in cleanup). */
  async cleanupLocations(codes: string[]): Promise<void> {
    if (codes.length === 0) return;
    const token = await apiToken("ADMIN");
    for (const code of codes) {
      try {
        await apiHelpers.unload(token, code);
      } catch {
        /* ignore */
      }
    }
  },
};
