import test from 'node:test';
import assert from 'node:assert/strict';
import { describeGoogleNonOAuthError, describeGoogleOAuthError } from '../../src/utils/googleAuthError.ts';
import { parseServerTime } from '../../src/utils/serverTime.ts';
import { installBrowserEventMocks } from './test-helpers.ts';

test('parseServerTime treats offsetless SQL timestamps as UTC and preserves explicit offsets', () => {
  const withoutOffset = parseServerTime('2026-12-05T10:30:00');
  const explicitUtc = parseServerTime('2026-12-05T10:30:00Z');
  const plusSeven = parseServerTime('2026-12-05T17:30:00+07:00');

  assert.equal(withoutOffset, explicitUtc);
  assert.equal(plusSeven, explicitUtc);
});

test('describeGoogleOAuthError and describeGoogleNonOAuthError return actionable Vietnamese messages', () => {
  const browser = installBrowserEventMocks('https://locker.example.vn');
  try {
    assert.ok(describeGoogleOAuthError({ error: 'access_denied' }).includes('Cho phép'));
    assert.ok(describeGoogleOAuthError({ error: 'invalid_client' }).includes('client ID'));
    assert.ok(
      describeGoogleOAuthError({ error: 'origin_mismatch' }).includes('https://locker.example.vn'),
    );
    assert.ok(describeGoogleOAuthError({ error: 'immediate_failed' }).includes('thử lại'));
    assert.equal(
      describeGoogleOAuthError({ error_description: 'Custom OAuth error' }),
      'Đăng nhập Google thất bại: Custom OAuth error',
    );
    assert.ok(describeGoogleOAuthError().includes('email và mật khẩu'));

    assert.ok(describeGoogleNonOAuthError({ type: 'popup_failed_to_open' }).includes('pop-up'));
    assert.ok(describeGoogleNonOAuthError({ type: 'popup_closed' }).includes('đóng cửa sổ'));
    assert.ok(describeGoogleNonOAuthError().includes('Không mở được'));
  } finally {
    browser.restore();
  }
});
