const USER_AGENT =
  process.env.INGEST_USER_AGENT ?? "RemoteJobsAggregator/0.1 (+https://github.com/)";

const MAX_BYTES = 25 * 1024 * 1024;

/** GET with timeout, size cap and polite user agent. Throws on non-2xx. */
export async function fetchText(url: string, timeoutMs = 30_000): Promise<string> {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json, application/rss+xml, */*" },
    signal: AbortSignal.timeout(timeoutMs),
    redirect: "follow",
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`GET ${url} -> HTTP ${res.status}`);
  const len = Number(res.headers.get("content-length") ?? 0);
  if (len > MAX_BYTES) throw new Error(`GET ${url} -> response too large (${len} bytes)`);
  // Read the stream and stop as soon as the cap is passed (Content-Length can be missing or lie).
  const reader = res.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      throw new Error(`GET ${url} -> response too large`);
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

/** Like fetchText, with one retry after a short pause (sources are sometimes slow). */
export async function fetchTextRetry(url: string, timeoutMs?: number): Promise<string> {
  try {
    return await fetchText(url, timeoutMs);
  } catch {
    await sleep(3_000);
    return fetchText(url, timeoutMs);
  }
}

export async function fetchJson<T = unknown>(url: string, timeoutMs = 45_000): Promise<T> {
  return JSON.parse(await fetchTextRetry(url, timeoutMs)) as T;
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
