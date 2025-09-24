// ❌ DEPRECATED: Do not use this file. Use lib/memoryStore.ts instead.
// This shim intentionally avoids filesystem operations so the app can run on
// read-only serverless filesystems (Vercel). It provides the minimal API
// used by legacy code (`session-manager`) as no-ops.

export default {
  loadSessionsFromDisk(): Record<string, unknown> | null {
    // No persistent storage in serverless environment.
    return null;
  },
  saveSessionsToDisk(_data: Record<string, unknown>): void {
    // Intentionally noop to avoid EROFS on read-only filesystems.
  },
};
