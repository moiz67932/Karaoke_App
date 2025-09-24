import { NextResponse } from 'next/server';
import { allSessions, saveSession } from '@/lib/memoryStore';
import type { ApiEnvelope } from '@/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function DELETE(_req: Request, context: any) {
  try {
    // Resolve params
    const resolved = (context && typeof context.params?.then === 'function')
      ? await context.params
      : context?.params ?? {};
    const deviceId = resolved.id;

    // sessionId required in query string or header
    const url = new URL(_req.url);
    let sessionId = url.searchParams.get('sessionId') || '';
    if (!sessionId) {
      const hdr = (_req.headers.get('x-session-id') || '').toString();
      if (hdr) sessionId = hdr;
    }
    if (!sessionId) {
      return NextResponse.json<ApiEnvelope<null>>(
        { ok: false, error: 'SESSION_ID_REQUIRED' },
        { status: 400 }
      );
    }

    const sessions = allSessions();
    const s = sessions.find(x => x.sessionId === sessionId);
    if (!s) {
      return NextResponse.json<ApiEnvelope<null>>(
        { ok: false, error: 'SESSION_NOT_FOUND' },
        { status: 404 }
      );
    }

    const before = s.devices.length;
    s.devices = s.devices.filter(d => d.id !== deviceId);
    if (s.devices.length === before) {
      return NextResponse.json<ApiEnvelope<null>>(
        { ok: false, error: 'DEVICE_NOT_FOUND' },
        { status: 404 }
      );
    }

    s.updatedAt = Date.now();
    saveSession(s); // ✅ fixed: save single session

    return NextResponse.json<ApiEnvelope<{ message: string }>>({
      ok: true,
      data: { message: 'Device removed' }
    });
  } catch (e: any) {
    return NextResponse.json<ApiEnvelope<null>>(
      { ok: false, error: e?.message || 'UNKNOWN' },
      { status: 500 }
    );
  }
}
