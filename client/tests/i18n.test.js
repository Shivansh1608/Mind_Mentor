import { describe, expect, it } from 'vitest';
import { TRANSLATIONS } from '../src/i18n/translations.js';

function flattenKeys(obj, prefix = '') {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v, full));
    } else {
      keys.push(full);
    }
  }
  return keys.sort();
}

describe('i18n Translation Parity', () => {
  it('ensures every supported language defines all English keys including Career Brain graph.* keys', () => {
    const baseKeys = flattenKeys(TRANSLATIONS.en);
    expect(baseKeys).toContain('graph.title');
    expect(baseKeys).toContain('graph.ingestTitle');
    expect(baseKeys).toContain('graph.buildGraph');
    expect(baseKeys).toContain('graph.linkedin');
    expect(baseKeys).toContain('graph.leetcode');

    for (const [lang, dict] of Object.entries(TRANSLATIONS)) {
      const langKeys = flattenKeys(dict);
      expect(langKeys, `Missing or extra keys in language "${lang}"`).toEqual(baseKeys);
    }
  });
});
