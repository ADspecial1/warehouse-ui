import type {
  Dashboard,
  Location,
  LoginResponse,
  Pallet,
  Role,
  Shuttle,
  StockEventRow,
  User,
} from "../types";

export const API_BASE_URL = __API_BASE_URL__;

const TOKEN_KEY = "warehouse_token";

// Token is kept in localStorage. Trade-off: it survives reloads and is simple,
// but is readable by any injected script (XSS). Acceptable for this assessment;
// a production app would prefer an httpOnly cookie. Documented in DESIGN.md.
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  status: number;
  code: string;
  errors?: Record<string, string[]>;

  constructor(
    status: number,
    code: string,
    message: string,
    errors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  // When true, a 401 does NOT clear the session / redirect (used by login).
  skipAuthRedirect?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const token = tokenStore.get();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Token ${token}`;

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  // A 401 on an authenticated request means the token is dead: drop it and
  // bounce to login. Login itself opts out via skipAuthRedirect.
  if (res.status === 401 && token && !options.skipAuthRedirect) {
    tokenStore.clear();
    if (window.location.pathname !== "/login") {
      window.location.assign("/login");
    }
  }

  if (!res.ok) {
    let payload: { detail?: string; code?: string; errors?: Record<string, string[]> } = {};
    try {
      payload = await res.json();
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(
      res.status,
      payload.code ?? "error",
      payload.detail ?? res.statusText,
      payload.errors,
    );
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export interface LoadBody {
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location_code: string;
}

export const api = {
  // auth
  login: (username: string, password: string) =>
    request<LoginResponse>("/api/auth/login/", {
      method: "POST",
      body: { username, password },
      skipAuthRedirect: true,
    }),
  logout: () => request<void>("/api/auth/logout/", { method: "POST" }),
  me: () => request<User>("/api/auth/me/"),

  // warehouse
  locations: () => request<Location[]>("/api/locations/"),
  pallets: (params?: { status?: string; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.status) q.set("status", params.status);
    if (params?.search) q.set("search", params.search);
    const qs = q.toString();
    return request<Pallet[]>(`/api/pallets/${qs ? `?${qs}` : ""}`);
  },
  shuttle: () => request<Shuttle>("/api/shuttle/"),
  load: (body: LoadBody) =>
    request<Pallet>("/api/operations/load/", { method: "POST", body }),
  unload: (locationCode: string) =>
    request<Pallet>("/api/operations/unload/", {
      method: "POST",
      body: { location_code: locationCode },
    }),

  // analytics
  dashboard: () => request<Dashboard>("/api/dashboard/"),
  events: (limit?: number) =>
    request<StockEventRow[]>(`/api/events/${limit ? `?limit=${limit}` : ""}`),

  // users (admin)
  users: () => request<User[]>("/api/users/"),
  createUser: (body: { username: string; role: Role; password: string }) =>
    request<User>("/api/users/", { method: "POST", body }),
  updateUser: (id: number, body: { role?: Role; is_active?: boolean }) =>
    request<User>(`/api/users/${id}/`, { method: "PATCH", body }),
  setPassword: (id: number, password: string) =>
    request<void>(`/api/users/${id}/set-password/`, {
      method: "POST",
      body: { password },
    }),
};
