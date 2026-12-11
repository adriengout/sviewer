/**
 * Options an integrator can pass to createPlugin() when registering the
 * chart (e.g. in Superset's MainPreset), without forking the plugin.
 */

export interface IframeOptions {
  /** iframe sandbox tokens. allow-scripts + allow-same-origin lets sViewer's
   *  own scripts run with sViewer's origin; only point the chart at a trusted
   *  sViewer. */
  sandbox: string;
  /** iframe referrerpolicy; '' leaves the browser default. */
  referrerPolicy: string;
}

export interface PluginOptions {
  iframe?: Partial<IframeOptions>;
  /**
   * Where to look for sViewer when a chart has no "sViewer URL" setting, in
   * order; relative URLs resolve against the Superset page. Each is probed
   * once (HEAD <url>ext/superset/extension.js). [] = never look: the chart
   * asks for a URL. Cross-origin entries need CORS and Superset's
   * connect-src to allow them.
   */
  sviewerCandidates?: string[];
}

export interface ResolvedOptions {
  iframe: IframeOptions;
  sviewerCandidates: string[];
}

/** Same-origin sViewer only: no public instance is assumed (DECISIONS.md X2). */
export const DEFAULT_SVIEWER_CANDIDATES: string[] = ['/sviewer/'];

export const DEFAULT_IFRAME: IframeOptions = {
  sandbox: 'allow-scripts allow-same-origin allow-popups allow-forms',
  referrerPolicy: '',
};

export function resolveOptions(options: PluginOptions = {}): ResolvedOptions {
  const candidates = Array.isArray(options.sviewerCandidates)
    ? options.sviewerCandidates.filter(c => typeof c === 'string' && c.trim() !== '').map(c => c.trim())
    : DEFAULT_SVIEWER_CANDIDATES;
  return {
    iframe: { ...DEFAULT_IFRAME, ...(options.iframe || {}) },
    sviewerCandidates: candidates,
  };
}
