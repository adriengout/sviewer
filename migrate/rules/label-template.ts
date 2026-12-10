/**
 * D4: 0.1 charts' label column becomes a label template.
 * label_col = c  →  label_template = "{{c}}", label_col removed.
 * A template already set wins (label_col is then dropped unused).
 *
 * Same labels as 0.1 (golden test), except: a numeric value is now sent as
 * text (sViewer shows the same), an empty-text value gives no label.
 */

import { Rule } from './types';

export const labelTemplate: Rule = {
  id: 'label-template',
  milestone: 'M1',
  appliesTo: ['sviewer_map'],
  describe: 'label_col c → label_template "{{c}}"',
  apply(fd) {
    if (!('label_col' in fd)) return fd;
    const { label_col: col, ...rest } = fd;
    const hasTemplate = typeof rest.label_template === 'string' && rest.label_template.trim() !== '';
    if (!hasTemplate && typeof col === 'string' && col !== '') rest.label_template = `{{${col}}}`;
    return rest;
  },
};
