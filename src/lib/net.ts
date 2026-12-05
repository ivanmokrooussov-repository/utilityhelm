export function fetchPublic(url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  return fetch(url, {
    ...init,
    headers,
    referrerPolicy: "no-referrer",
    credentials: "omit",
    signal: init.signal ?? AbortSignal.timeout(20000),
  });
}

export async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) throw new Error(`The service returned HTTP ${response.status}.`);
  return (await response.json()) as T;
}
