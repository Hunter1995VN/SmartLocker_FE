import test from 'node:test';
import assert from 'node:assert/strict';
import apiClient from '../../src/api/client.ts';
import {
  cancelBooking,
  createBooking,
  extendBooking,
  getBookingById,
  getCancelPreview,
  getMyBookings,
  payOverdueFee,
  syncPayment,
} from '../../src/api/bookingService.ts';
import { installStorageMocks, mockApiAdapter } from './test-helpers.ts';

test('booking lifecycle API functions call expected REST endpoints and return server envelopes', async () => {
  const storage = installStorageMocks();
  storage.localStorage.setItem('smartlocker_token', 'jwt-test-token');

  const mock = mockApiAdapter(apiClient, (req) => ({
    data: {
      success: true,
      message: `${req.method} ${req.url}`,
      data: {
        bookingId: 'bk-1',
        bookingCode: 'BK-001',
        amount: 30000,
        paymentUrl: 'https://pay.payos.vn/web/100',
      },
    },
  }));

  try {
    const created = await createBooking({
      stationId: 'st-1',
      size: 'S',
      startAt: '2026-12-06T09:00:00Z',
      endAt: '2026-12-06T11:00:00Z',
      voucherCode: 'SALE20',
    });
    assert.equal(created.success, true);
    assert.equal(mock.calls[0].method, 'POST');
    assert.equal(mock.calls[0].url, '/api/Bookings');
    assert.equal((mock.calls[0].data as { voucherCode?: string }).voucherCode, 'SALE20');

    await getBookingById('bk-1');
    assert.equal(mock.calls[1].method, 'GET');
    assert.equal(mock.calls[1].url, '/api/Bookings/bk-1');

    await getMyBookings('ALL', 2, 10);
    assert.equal(mock.calls[2].method, 'GET');
    assert.equal(mock.calls[2].url, '/api/Bookings/my');
    assert.deepEqual(mock.calls[2].params, { page: 2, pageSize: 10 });

    await getMyBookings('STORED', 1, 5);
    assert.deepEqual(mock.calls[3].params, { page: 1, pageSize: 5, status: 'STORED' });

    await extendBooking('bk-1', { newEndAt: '2026-12-06T13:00:00Z' });
    assert.equal(mock.calls[4].method, 'POST');
    assert.equal(mock.calls[4].url, '/api/Bookings/bk-1/extend');

    await getCancelPreview('bk-1');
    assert.equal(mock.calls[5].method, 'GET');
    assert.equal(mock.calls[5].url, '/api/Bookings/bk-1/cancel-preview');

    await cancelBooking('bk-1', { reason: 'Changed plan' });
    assert.equal(mock.calls[6].method, 'POST');
    assert.equal(mock.calls[6].url, '/api/Bookings/bk-1/cancel');
    assert.deepEqual(mock.calls[6].data, { reason: 'Changed plan' });

    await payOverdueFee('bk-1');
    assert.equal(mock.calls[7].method, 'POST');
    assert.equal(mock.calls[7].url, '/api/Bookings/bk-1/pay-overdue');

    await syncPayment(998877);
    assert.equal(mock.calls[8].method, 'POST');
    assert.equal(mock.calls[8].url, '/api/payments/sync/998877');

    // Verify JWT token was automatically injected by apiClient interceptor
    const authHeader = (mock.calls[0].headers as { Authorization?: string } | undefined)?.Authorization;
    assert.equal(authHeader, 'Bearer jwt-test-token');
  } finally {
    mock.restore();
    storage.restore();
  }
});
