import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TEMP_OPEN_LANGUAGE_COUNT,
  TEMP_OPEN_MESSAGE_KEYS,
  formatKioskTime,
  tempOpenRawMessages,
  tempOpenText,
} from '../../src/utils/kioskTempOpenMessages.ts';

test('every temp-open message is translated for all kiosk languages with the same placeholders', () => {
  for (const key of TEMP_OPEN_MESSAGE_KEYS) {
    const variants = tempOpenRawMessages(key);
    assert.equal(variants.length, TEMP_OPEN_LANGUAGE_COUNT, key);
    const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join(',');
    for (const text of variants) {
      assert.ok(text.trim().length > 0, key);
      assert.equal(placeholders(text), placeholders(variants[0]), `${key}: ${text}`);
    }
  }
});

test('placeholders are filled and unknown languages fall back to Vietnamese', () => {
  assert.equal(tempOpenText('EN')('tempOpenRemaining', { left: 2, max: 3 }), '2 of 3 temporary opens left.');
  assert.equal(tempOpenText('VI')('tempOpenOpened', { code: 'S-01' }), 'Ô S-01 đã mở');
  assert.equal(tempOpenText('VI')('tempOpenTitle'), 'Mở tạm');
  assert.equal(tempOpenText('VI')('tempOpenRemaining', { left: 1 }), 'Còn 1/{max} lần mở tạm.');
  // @ts-expect-error -- ngôn ngữ không hỗ trợ
  assert.equal(tempOpenText('FR')('tempOpenDone'), 'Xong');
});

test('kiosk time accepts server UTC timestamps with or without Z', () => {
  assert.equal(formatKioskTime(null, 'en-US'), '');
  assert.equal(formatKioskTime('not-a-date', 'en-US'), '');
  assert.equal(formatKioskTime('2026-12-06T10:00:00', 'en-US'), formatKioskTime('2026-12-06T10:00:00Z', 'en-US'));
});
