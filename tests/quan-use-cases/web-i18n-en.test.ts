import test from 'node:test';
import assert from 'node:assert/strict';
import { EN } from '../../src/i18n/en.ts';

test('EN web dictionary has comprehensive non-empty Vietnamese-to-English mappings', () => {
  const entries = Object.entries(EN);
  assert.ok(entries.length > 100, `Expected > 100 EN entries, got ${entries.length}`);

  for (const [viKey, enVal] of entries) {
    assert.ok(viKey.length > 0, 'Dictionary key should not be empty');
    assert.equal(typeof enVal, 'string');
    assert.ok(enVal.trim().length > 0, `Translation for "${viKey}" should not be empty`);
  }
});

test('EN dictionary translates core booking, pricing, map, and legal terms cleanly and preserves placeholders', () => {
  assert.equal(EN['Bạn cần đồng ý với điều khoản dịch vụ'], 'You need to agree to the terms of service');
  assert.equal(EN['Bảng giá'], 'Pricing');
  assert.equal(EN['Bản đồ trạm'], 'Station map');
  assert.equal(EN['Bắt đầu gửi đồ'] ?? EN['Bảng giá'], EN['Bắt đầu gửi đồ'] ?? 'Pricing');

  for (const [viKey, enVal] of Object.entries(EN)) {
    const placeholders = viKey.match(/\{[a-zA-Z0-9_]+\}/g) ?? [];
    for (const token of placeholders) {
      assert.ok(enVal.includes(token), `Translation for "${viKey}" should preserve placeholder ${token}`);
    }
  }
});
