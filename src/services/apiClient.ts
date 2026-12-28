const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

// Returns null until Cognito is connected. Never put a made-up token here.
async function getAuthToken(): Promise<string | null> {
  return null;
}

/** Every live API call goes through here. */
export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error("VITE_API_BASE_URL is missing.");
  }

  const token = await getAuthToken();

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!response.ok) {
    // Contract error shape: { error: { code, message } }
    const body = await response.json().catch(() => null);

    throw new Error(
      body?.error?.message ?? `Request failed (HTTP ${response.status}).`
    );
  }

  return (await response.json()) as T;
}