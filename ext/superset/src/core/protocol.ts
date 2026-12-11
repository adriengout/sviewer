/**
 * What the sViewer inside the iframe supports, from its sv:ready message.
 * Contract: sViewer ext/superset/PROTOCOL.md.
 *
 * Pure: no React, no Superset import.
 */

export interface Bridge {
  /** 0 = sViewer older than the capabilities mechanism */
  protocol: number;
  capabilities: string[];
}

/** Before any sv:ready, or from an sViewer that sends a bare sv:ready. */
export const LEGACY_BRIDGE: Bridge = { protocol: 0, capabilities: [] };

/** Read protocol + capabilities from an sv:ready payload; tolerant of junk. */
export function parseReady(data: unknown): Bridge {
  const d = (data || {}) as { protocol?: unknown; capabilities?: unknown };
  const protocol = typeof d.protocol === 'number' && Number.isInteger(d.protocol) && d.protocol > 0 ? d.protocol : 0;
  const capabilities = protocol > 0 && Array.isArray(d.capabilities)
    ? d.capabilities.filter((c): c is string => typeof c === 'string')
    : [];
  return { protocol, capabilities };
}

/**
 * sViewer core also sends an sv:ready (with hardConfig, no protocol). Keep the
 * richer of the two, whatever order they arrive in.
 */
export function mergeReady(current: Bridge, next: Bridge): Bridge {
  return next.protocol >= current.protocol && next.protocol > 0 ? next : current;
}

export function hasCapability(b: Bridge, name: string): boolean {
  return b.capabilities.includes(name);
}
