import test from 'node:test';
import assert from 'node:assert/strict';
import { readTicketQrHint } from '../../src/utils/kioskTicketQr.ts';
import { offlineTicketStore, type OfflineTicketData } from '../../src/utils/offlineTicketStore.ts';
import { installStorageMocks } from './test-helpers.ts';

function makeTicket(bookingId: string, validUntilIso: string): Omit<OfflineTicketData, 'cachedAt'> {
  return {
    bookingId,
    bookingCode: `BK-${bookingId}`,
    stationId: 'st-1',
    stationName: 'Han Market',
    stationAddress: 'Da Nang',
    lockerSize: 'M',
    accessPin: '12345678',
    offlineHmacToken: 'hmac.token',
    qrData: 'qr-payload',
    startAt: new Date(Date.now() - 3600_000).toISOString(),
    endAt: validUntilIso,
    validUntil: validUntilIso,
    isOfflineReady: true,
    securityAlgorithm: 'HMAC-SHA256',
    instructions: 'Scan at kiosk',
  };
}

test('offlineTicketStore saves, overwrites duplicates, checks validity, removes, and cleans >72h expired tickets', () => {
  const storage = installStorageMocks();
  try {
    const future = new Date(Date.now() + 2 * 3600_000).toISOString();
    const recentExpired = new Date(Date.now() - 10 * 3600_000).toISOString();
    const oldExpired = new Date(Date.now() - 80 * 3600_000).toISOString();

    offlineTicketStore.saveTicket(makeTicket('bk-1', future));
    offlineTicketStore.saveTicket({ ...makeTicket('bk-1', future), accessPin: '87654321' });
    offlineTicketStore.saveTicket(makeTicket('bk-recent-exp', recentExpired));
    offlineTicketStore.saveTicket(makeTicket('bk-old-exp', oldExpired));

    assert.equal(offlineTicketStore.getAllTickets().length, 3);
    const fetched = offlineTicketStore.getTicket('bk-1');
    assert.ok(fetched);
    assert.equal(fetched.accessPin, '87654321');
    assert.equal(offlineTicketStore.isTicketValid(fetched), true);

    const expiredTicket = offlineTicketStore.getTicket('bk-recent-exp')!;
    assert.equal(offlineTicketStore.isTicketValid(expiredTicket), false);

    offlineTicketStore.cleanExpiredTickets();
    const remainingIds = offlineTicketStore.getAllTickets().map((t) => t.bookingId);
    assert.deepEqual(remainingIds, ['bk-1', 'bk-recent-exp']);

    offlineTicketStore.removeTicket('bk-recent-exp');
    assert.equal(offlineTicketStore.getAllTickets().length, 1);
  } finally {
    storage.restore();
  }
});

test('readTicketQrHint parses Base64 and Base64URL ticket payloads and rejects invalid tokens', () => {
  const payload = JSON.stringify({
    bookingId: '11111111-1111-1111-1111-111111111111',
    stationId: 'AABBCCDD-1111-2222-3333-444455556666',
    nonce: 'nonce-abc-123',
    expiresAt: '2026-12-06T12:00:00',
  });
  const base64 = btoa(payload);
  const base64Url = base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  const parsedStd = readTicketQrHint(base64);
  assert.ok(parsedStd);
  assert.equal(parsedStd.stationId, 'aabbccdd-1111-2222-3333-444455556666');
  assert.equal(parsedStd.expiresAt, Date.parse('2026-12-06T12:00:00Z'));

  const parsedUrl = readTicketQrHint(`  ${base64Url}  `);
  assert.ok(parsedUrl);
  assert.equal(parsedUrl.stationId, parsedStd.stationId);

  assert.equal(readTicketQrHint('too-short'), null);
  assert.equal(readTicketQrHint(btoa(JSON.stringify({ stationId: 'only-station-without-nonce-field-long-enough' }))), null);
  assert.equal(readTicketQrHint('!@#$%^&*()_invalid_base64_payload_string_over_40_chars'), null);
});
