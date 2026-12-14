import { describe, expect, it as test } from 'vitest';
import { it } from './it';
import { translations } from './translations';

const en = translations.en as Record<string, string>;
const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

describe('Italian', () => {
  test('translates every English key and nothing else', () => {
    expect(Object.keys(it).sort()).toEqual(Object.keys(en).sort());
  });

  test('keeps every placeholder and leaves no string empty', () => {
    const broken = Object.entries(it as Record<string, string>).filter(([key, text]) =>
      !text.trim() || placeholders(text).join() !== placeholders(en[key]).join());
    expect(broken).toEqual([]);
  });

  test('holds no Cyrillic or CJK left over from another language', () => {
    const script = /[\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/;
    const foreign = Object.entries(it as Record<string, string>).filter(([key, text]) => script.test(text) && !script.test(en[key]));
    expect(foreign).toEqual([]);
  });

  test('counts songs in Italian', () => {
    const one = translations.it[`songCount_${new Intl.PluralRules('it').select(1)}` as 'songCount_one'];
    const many = translations.it[`songCount_${new Intl.PluralRules('it').select(3)}` as 'songCount_other'];
    expect([one, many].map(text => text.replace('{count}', '·'))).toEqual(['· brano', '· brani']);
  });
});
