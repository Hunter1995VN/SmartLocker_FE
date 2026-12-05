import test from 'node:test';
import assert from 'node:assert/strict';
import {
  I18N_DICTIONARY,
  SUPPORTED_LANGUAGES,
  type KioskLanguage,
} from '../../src/utils/kioskI18n.ts';
import { kioskLocales, kioskText } from '../../src/utils/kioskMessages.ts';

const EXPECTED_CODES: KioskLanguage[] = ['VI', 'EN', 'JA', 'KO', 'ZH'];

test('SUPPORTED_LANGUAGES and I18N_DICTIONARY cover all 5 languages with complete keys', () => {
  const codes = SUPPORTED_LANGUAGES.map((l) => l.code);
  for (const code of EXPECTED_CODES) {
    assert.ok(codes.includes(code), `Missing language option ${code}`);
    assert.ok(kioskLocales[code], `Missing locale mapping for ${code}`);
  }

  const baseKeys = Object.keys(I18N_DICTIONARY.VI).sort();
  assert.ok(baseKeys.length >= 30);

  for (const code of EXPECTED_CODES) {
    const dict = I18N_DICTIONARY[code];
    assert.deepEqual(Object.keys(dict).sort(), baseKeys, `Key mismatch in ${code} dictionary`);
    for (const key of baseKeys) {
      const value = dict[key as keyof typeof dict];
      assert.ok(typeof value === 'string' && value.trim().length > 0, `Empty value ${code}.${key}`);
    }
  }
});

test('kioskText returns localized strings and preserves template placeholders across all 5 languages', () => {
  for (const code of EXPECTED_CODES) {
    const t = kioskText(code);
    assert.ok(t('selfService').trim().length > 0);
    assert.ok(t('book').trim().length > 0);
    assert.ok(t('autoResetIn').includes('{s}'), `Missing {s} placeholder in ${code}.autoResetIn`);
    assert.ok(
      t('qrWrongStation').includes('{station}'),
      `Missing {station} placeholder in ${code}.qrWrongStation`,
    );
    assert.ok(t('prohibitedConsentRequired').trim().length > 0);
  }
});
