import test from 'node:test';
import assert from 'node:assert/strict';
import type { KioskLanguage } from '../../src/utils/kioskI18n.ts';
import { kioskStateLabel, kioskStateTranslations } from '../../src/utils/kioskStateLabels.ts';

const LANGUAGES: KioskLanguage[] = ['VI', 'EN', 'JA', 'KO', 'ZH'];

test('kioskStateTranslations defines non-empty translations for all 5 kiosk languages on every state', () => {
  const entries = Object.entries(kioskStateTranslations);
  assert.ok(entries.length >= 25);

  for (const [stateKey, row] of entries) {
    assert.equal(row.length, 5, `${stateKey} should have exactly 5 language entries`);
    for (const label of row) {
      assert.ok(label.trim().length > 0, `${stateKey} has an empty translation`);
    }
  }
});

test('kioskStateLabel translates booking and locker statuses accurately and falls back cleanly', () => {
  assert.equal(kioskStateLabel('VI', 'AVAILABLE'), 'Trống');
  assert.equal(kioskStateLabel('EN', 'AVAILABLE'), 'Available');
  assert.equal(kioskStateLabel('JA', 'STORED'), '保管中');
  assert.equal(kioskStateLabel('KO', 'PENDING_PAYMENT'), '결제 대기');
  assert.equal(kioskStateLabel('ZH', 'MAINTENANCE'), '维护中');

  for (const lang of LANGUAGES) {
    assert.equal(kioskStateLabel(lang, 'NON_EXISTENT_STATE'), kioskStateLabel(lang, 'UNKNOWN'));
  }
});
