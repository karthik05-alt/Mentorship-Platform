export const API_BASE_URL =
  import.meta.env["VITE_API_BASE_URL"] ?? "http://localhost:8081/api";

export const MOCK_MODE = false;

export async function apiGet<T>(
  path: string,
  fallback?: T,
  headers: Record<string, string> = {}
): Promise<T> {
  if (MOCK_MODE && fallback !== undefined) {
    return delay(fallback);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error: any = new Error(data.message || data.error || `GET ${path} failed: ${res.status}`);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data as T;
}

export async function apiPost<T, B = unknown>(
  path: string,
  body: B,
  fallback?: T,
  headers: Record<string, string> = {}
): Promise<T> {
  if (MOCK_MODE && fallback !== undefined) {
    return delay(fallback);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error: any = new Error(data.message || data.error || `POST ${path} failed: ${res.status}`);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data as T;
}

export async function apiPatch<T, B = unknown>(
  path: string,
  body: B,
  headers: Record<string, string> = {}
): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error: any = new Error(data.message || data.error || `PATCH ${path} failed: ${res.status}`);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data as T;
}

export async function apiDelete<T>(
  path: string,
  headers: Record<string, string> = {}
): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error: any = new Error(data.message || data.error || `DELETE ${path} failed: ${res.status}`);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data as T;
}

function delay<T>(value: T, ms = 180): Promise<T> {
  return new Promise((resolve) =>
    setTimeout(() => resolve(value), ms)
  );
}