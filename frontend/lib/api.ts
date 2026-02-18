export const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL ?? "";

export async function getBackendToken(): Promise<string> {
  const res = await fetch("/api/backend-token", { cache: "no-store" });
  if (!res.ok) {
    throw new Error("Not authenticated");
  }
  const data = await res.json();
  return data.token as string;
}

export async function backendFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getBackendToken();
  const res = await fetch(`${backendUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(init.headers ?? {})
    },
    cache: "no-store"
  });
  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Request failed: ${res.status}`);
  }
  return res.json();
}
