const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

async function parseResponse(res) {
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }
  return data;
}

let refreshPromise = null;

async function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
    }).finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export async function apiRequest(path, options = {}, retry = true) {
  const { method = "GET", body, headers } = options;
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: "include",
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(headers || {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // Only treat 401 as an expired session when our own auth middleware says so.
  // Upstream gateway errors (e.g. Razorpay 401) must NOT trigger token rotation.
  const isSessionAuthError = res.headers.get("X-Auth-Required") === "1";
  if (res.status === 401 && isSessionAuthError && retry && !path.startsWith("/api/auth/refresh")) {
    // Try refresh once (works for both user and admin sessions using same cookie)
    const refresh = await refreshSession();
    if (refresh.ok) {
      return apiRequest(path, options, false);
    }
  }

  const data = await parseResponse(res);
  if (!res.ok) {
    const issues = Array.isArray(data?.issues)
      ? data.issues.map((i) => i.message).filter(Boolean)
      : [];
    const msg = issues.length ? issues[0] : (data?.message || `Request failed (${res.status})`);
    const err = new Error(msg);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  get: (path) => apiRequest(path),
  post: (path, body) => apiRequest(path, { method: "POST", body }),
  patch: (path, body) => apiRequest(path, { method: "PATCH", body }),
  del: (path) => apiRequest(path, { method: "DELETE" }),
};
