import "server-only";
import { Client } from "basic-ftp";
import { PassThrough } from "stream";

// Server-only helper to fetch the random video IDs list from FTP
export async function fetchVideoList(): Promise<string[]> {
  const envHost = process.env.FTP_HOST?.trim();
  const hostCandidates = [
    envHost,
    "ftp.jukeboxkaraoke.net",
    "jukeboxkaraoke.net",
    // Note: intentionally skip invalid IP fallback by default; set FTP_HOST to force a specific host/IP.
  ].filter(Boolean) as string[];

  const port = Number(process.env.FTP_PORT || 21);
  const user = process.env.FTP_USER || "test@jukeboxkaraoke.net";
  const password = process.env.FTP_PASSWORD || "Acklins@62";
  const remotePath = process.env.FTP_RANDOM_LIST_PATH || "/videos/random_videos.txt";
  const OP_TIMEOUT_MS = Number(process.env.FTP_TIMEOUT_MS || 7000);
  const BUDGET_MS = Number(process.env.FTP_BUDGET_MS || 12000);
  const CONNECT_RETRIES = Math.max(1, Number(process.env.FTP_CONNECT_RETRIES || 2));
  const start = Date.now();

  for (const host of hostCandidates) {
    const client = new Client();
    try {
  await connectWithRetries(client, { host, port, user, password, secure: false }, OP_TIMEOUT_MS, CONNECT_RETRIES, host);

      const text = await tryFetchText(client, remotePath, OP_TIMEOUT_MS)
        ?? (budgetExceeded(start, BUDGET_MS) ? null : await tryFetchFromCandidatePaths(client, OP_TIMEOUT_MS, start, BUDGET_MS))
        ?? (budgetExceeded(start, BUDGET_MS) ? null : await tryDiscoverAndFetch(client, "random_videos.txt", OP_TIMEOUT_MS, start, BUDGET_MS));

      if (text && text.length) {
        const ids = text
          .split(/\r?\n/)
          .map((x) => x.trim())
          .filter(Boolean);
        if (ids.length > 0) return ids;
      }
      console.warn(`[ftpClient] Empty list from ${host}`);
    } catch (err) {
      console.error(`[ftpClient] FTP fetch failed for host ${host}:`, err);
    } finally {
      client.close();
    }
    if (budgetExceeded(start, BUDGET_MS)) break;
  }

  // All attempts failed
  return [];
}

async function tryFetchText(client: Client, path: string, timeoutMs: number): Promise<string | null> {
  try {
    const chunks: Buffer[] = [];
    const dest = new PassThrough();
    dest.on("data", (c) => chunks.push(Buffer.from(c)));
    await withTimeout(client.downloadTo(dest, path), timeoutMs, `download ${path}`);
    return Buffer.concat(chunks).toString("utf8");
  } catch (e) {
    // 550 not found is common if path differs per host
    return null;
  }
}

async function tryFetchFromCandidatePaths(client: Client, timeoutMs: number, start: number, budgetMs: number): Promise<string | null> {
  const candidates = [
    "/random_videos.txt",
    "/videos/random_videos.txt",
    "/public_html/random_videos.txt",
    "/public_html/videos/random_videos.txt",
    "/httpdocs/random_videos.txt",
    "/httpdocs/videos/random_videos.txt",
  ];
  for (const p of candidates) {
    const text = await tryFetchText(client, p, timeoutMs);
    if (text) return text;
    if (budgetExceeded(start, budgetMs)) break;
  }
  return null;
}

async function tryDiscoverAndFetch(client: Client, fileName: string, timeoutMs: number, start: number, budgetMs: number): Promise<string | null> {
  const dirs = ["/", "/videos", "/public_html", "/public_html/videos", "/httpdocs", "/httpdocs/videos"];
  for (const dir of dirs) {
    try {
      const list = await withTimeout(client.list(dir), timeoutMs, `list ${dir}`);
      const match = list.find((e) => e.isFile && e.name.toLowerCase() === fileName.toLowerCase());
      if (match) {
        const full = dir.endsWith("/") ? `${dir}${match.name}` : `${dir}/${match.name}`;
        const text = await tryFetchText(client, full, timeoutMs);
        if (text) return text;
      }
    } catch {
      // ignore list errors and continue
    }
    if (budgetExceeded(start, budgetMs)) break;
  }
  return null;
}

async function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  let t: NodeJS.Timeout | null = null;
  try {
    return await Promise.race([
      p,
      new Promise<T>((_, rej) => {
        t = setTimeout(() => rej(new Error(`Timeout after ${ms}ms: ${label}`)), ms);
      }),
    ]) as T;
  } finally {
    if (t) clearTimeout(t);
  }
}

function budgetExceeded(start: number, budgetMs: number): boolean {
  return Date.now() - start > budgetMs;
}

async function connectWithRetries(
  client: Client,
  options: { host: string; port: number; user: string; password: string; secure: boolean },
  timeoutMs: number,
  retries: number,
  hostLabel: string,
): Promise<void> {
  let lastErr: unknown;
  for (let i = 0; i < retries; i++) {
    try {
      await withTimeout(client.access(options), timeoutMs, `connect ${hostLabel} (attempt ${i + 1})`);
      return;
    } catch (e) {
      lastErr = e;
      if (i < retries - 1) {
        // brief delay before retry
        await new Promise((r) => setTimeout(r, 200));
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`Failed to connect ${hostLabel}`);
}
