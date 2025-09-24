// lib/memoryStore.ts
import { Session, BusinessConfig } from "@/types";
import crypto from "crypto";

const sessions: Session[] = [];
const hostcodes: BusinessConfig[] = [
  { hostcode: "919190", businessName: "Scret Lounge", slogan: "Let’s Have Some Fun", flyerUrl: "/flyers/default.jpg" },
  { hostcode: "777777", businessName: "Da BoatHouse Cafe", slogan: "Da BoatHouse Cafe", flyerUrl: "/flyers/boathouse.jpg" },
];
const randomVideos: string[] = [
  "dQw4w9WgXcQ","hTWKbfoikeg","fJ9rUzIMcZQ","ktvTqknDobU","Zi_XLOBDo_Y",
  "3JZ4pnNtyxQ","kXYiU_JCYtU","CevxZvSJLk8","09R8_2nJtjg","RubBzkZzpUA"
];

export function getHostcodes() {
  return hostcodes;
}

export function getRandomIds() {
  return randomVideos;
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
