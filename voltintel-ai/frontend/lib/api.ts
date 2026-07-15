export type Envelope<T> = { data: T; meta: Record<string, unknown>; error: null | { code: string; message: string } };

export const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://127.0.0.1:8000";

export async function api<T>(path: string, token?: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {})
    },
    cache: "no-store"
  });
  if (!response.ok) {
    throw new Error(`API ${response.status}: ${await response.text()}`);
  }
  const envelope = (await response.json()) as Envelope<T>;
  if (envelope.error) {
    throw new Error(envelope.error.message);
  }
  return envelope.data;
}

export async function demoLogin(role = "Fleet Manager") {
  return api<{ access_token: string; user: { role: string; full_name: string; email: string }; modules: string[] }>(`/api/v1/auth/demo-login?role=${encodeURIComponent(role)}`, undefined, {
    method: "POST"
  });
}

