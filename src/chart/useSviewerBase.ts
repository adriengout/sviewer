/**
 * The sViewer base URL the chart shows: the chart setting when set, else the
 * first integrator candidate that answers (see core/resolve.ts).
 */

import { useEffect, useState } from 'react';
import { Resolution, SviewerResolver } from '../core/resolve';

export function useSviewerBase(
  chartBase: string,
  candidates: string[],
  resolver: SviewerResolver,
): Resolution {
  // Candidates arrive as a new array on every transformProps run: key by content.
  const key = candidates.join('\n');
  const [auto, setAuto] = useState<{ key: string; res: Resolution }>(
    () => ({ key, res: resolver.peek(candidates) }));

  useEffect(() => {
    if (chartBase || candidates.length === 0) return undefined;
    let live = true;
    resolver.find(candidates).then(res => { if (live) setAuto({ key, res }); });
    return () => { live = false; };
  // candidates is represented by key
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chartBase, key, resolver]);

  if (chartBase) return { status: 'found', base: chartBase, source: 'chart' };
  return auto.key === key ? auto.res : resolver.peek(candidates);
}
