const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api/v1";

export class ApiClientError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

let authToken: string | null = null;
let onSessionEnded: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

// Called when a signed-in request comes back 401: the token expired or was
// signed out (password changed, or "log out everywhere" on another device).
// The API returns 401 to a signed-in request for nothing else.
export function setSessionEndedHandler(handler: (() => void) | null) {
  onSessionEnded = handler;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const isFormData = options.body instanceof FormData;

  const headers: Record<string, string> = {
    ...(options.body && !isFormData ? { "Content-Type": "application/json" } : {}),
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    ...(options.headers as Record<string, string> | undefined),
  };

  const sentToken = authToken;
  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  // Only if the token that failed is still the current one: a request that
  // overlapped a fresh login must not sign the new session out.
  if (res.status === 401 && sentToken && sentToken === authToken) onSessionEnded?.();

  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json().catch(() => undefined);

  if (!res.ok) {
    throw new ApiClientError(res.status, data?.error ?? res.statusText, data?.details);
  }

  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  postForm: <T>(path: string, form: FormData) => request<T>(path, { method: "POST", body: form }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};
