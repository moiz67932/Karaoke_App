// lib/memoryStore.ts
import { Session, BusinessConfig } from "@/types";
import crypto from "crypto";
import { fetchVideoList } from "./ftpClient";

// Ensure a single sessions array across hot reloads and route module graphs
const g = globalThis as unknown as { __karaoke_sessions__?: Session[] };
const sessions: Session[] = g.__karaoke_sessions__ ||= [];
const hostcodes: BusinessConfig[] = [
  { hostcode: "919190", businessName: "Scret Lounge", slogan: "Let’s Have Some Fun", flyerUrl: "/flyers/default.jpg" },
  { hostcode: "777777", businessName: "Da BoatHouse Cafe", slogan: "Da BoatHouse Cafe", flyerUrl: "/flyers/boathouse.jpg" },
];
// simple in-memory cache for FTP-loaded IDs (refresh every 10 minutes)
let cachedIds: string[] | null = null;
let cacheTime = 0;
const CACHE_TTL_MS = 10 * 60 * 1000;

export function getHostcodes() {
  return hostcodes;
}

export async function getRandomIds(): Promise<string[]> {
  const now = Date.now();
  if (cachedIds && now - cacheTime < CACHE_TTL_MS) return cachedIds;

  const ids = await fetchVideoList();
  if (ids && ids.length > 0) {
    cachedIds = ids;
    cacheTime = now;
    return ids;
  }

  // Fallback: safe demo list (kept server-side only)
  const fallback = [
    "dQw4w9WgXcQ",
    "fJ9rUzIMcZQ",
    "kXYiU_JCYtU",
  ];
  cachedIds = fallback;
  cacheTime = now;
  return fallback;
}

export function allSessions() {
  return sessions;
}

export function saveSession(s: Session) {
  const idx = sessions.findIndex(x => x.sessionId === s.sessionId);
  if (idx >= 0) sessions[idx] = s;
  else sessions.push(s);
}

export function uuid() {
  return crypto.randomUUID();
}
