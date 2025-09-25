import { NextResponse } from "next/server";
import { allSessions, getHostcodes, saveSession, uuid } from "@/lib/memoryStore";
import type { ApiEnvelope, Session } from "@/types";

export const dynamic = "force-dynamic";
export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const hostcode: string = (body.hostcode ?? "").toString().trim();
    if (!hostcode) {
      return NextResponse.json<ApiEnvelope<null>>({ ok: false, error: "HOSTCODE_REQUIRED" }, { status: 400 });
    }

    const configs = getHostcodes();
    const found = configs.find(c => c.hostcode === hostcode);
    if (!found) {
      return NextResponse.json<ApiEnvelope<null>>({ ok: false, error: "INVALID_HOSTCODE" }, { status: 401 });
    }

    let session = allSessions().find(s => s.hostcode === hostcode);
    if (!session) {
      session = {
        sessionId: uuid(),
        hostcode,
        business: {
          businessName: found.businessName,
          slogan: found.slogan || "",
          flyerUrl: found.flyerUrl || ""
        },
        devices: [],
        queue: [],
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      saveSession(session);
    }

    return NextResponse.json<ApiEnvelope<Session>>({ ok: true, data: session });
  } catch (e: any) {
    return NextResponse.json<ApiEnvelope<null>>({ ok: false, error: e?.message || "UNKNOWN" }, { status: 500 });
  }
}
