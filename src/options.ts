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
}

export interface ResolvedOptions {
  iframe: IframeOptions;
}

export const DEFAULT_IFRAME: IframeOptions = {
  sandbox: 'allow-scripts allow-same-origin allow-popups allow-forms',
  referrerPolicy: '',
};

export function resolveOptions(options: PluginOptions = {}): ResolvedOptions {
  return { iframe: { ...DEFAULT_IFRAME, ...(options.iframe || {}) } };
}
