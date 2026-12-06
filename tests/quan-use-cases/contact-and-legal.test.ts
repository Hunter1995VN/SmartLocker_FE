import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONTACT,
  LEGAL_EVENT,
  mailtoHref,
  openLegal,
  openSupport,
  SUPPORT_EVENT,
  type LegalKind,
} from '../../src/utils/contact.ts';
import { installBrowserEventMocks } from './test-helpers.ts';

test('CONTACT provides default support hotline, email, and encoded mailto link', () => {
  assert.equal(CONTACT.hotlineLabel, '1900 1234');
  assert.equal(CONTACT.hotlineTel, '19001234');
  assert.equal(CONTACT.email, 'support@smartlocker.vn');

  const href = mailtoHref('Hỗ trợ mở tủ BK-001');
  assert.equal(
    href,
    'mailto:support@smartlocker.vn?subject=H%E1%BB%97%20tr%E1%BB%A3%20m%E1%BB%9F%20t%E1%BB%A7%20BK-001',
  );
});

test('openSupport and openLegal dispatch CustomEvents for support and policy modals', () => {
  const browser = installBrowserEventMocks();
  try {
    let supportCount = 0;
    const openedKinds: LegalKind[] = [];

    browser.windowTarget.addEventListener(SUPPORT_EVENT, () => {
      supportCount += 1;
    });
    browser.windowTarget.addEventListener(LEGAL_EVENT, (ev) => {
      openedKinds.push((ev as CustomEvent<LegalKind>).detail);
    });

    openSupport();
    openLegal('terms');
    openLegal('refund');
    openLegal('overdue');
    openLegal('privacy');

    assert.equal(supportCount, 1);
    assert.deepEqual(openedKinds, ['terms', 'refund', 'overdue', 'privacy']);
  } finally {
    browser.restore();
  }
});
