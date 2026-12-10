/**
 * Rule factory: a setting renamed (D5). The value moves to the new key; a value
 * already under the new key wins (the old one is then dropped).
 */

import { Rule } from './types';

export function renameRule(id: string, milestone: string, appliesTo: string[], from: string, to: string): Rule {
  return {
    id,
    milestone,
    appliesTo,
    describe: `${from} → ${to}`,
    apply(fd) {
      if (!(from in fd)) return fd;
      const { [from]: old, ...rest } = fd;
      if (!(to in rest) || rest[to] === null || rest[to] === undefined || rest[to] === '') rest[to] = old;
      return rest;
    },
  };
}
