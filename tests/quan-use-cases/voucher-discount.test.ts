import test from 'node:test';
import assert from 'node:assert/strict';
import apiClient from '../../src/api/client.ts';
import {
  computeVoucherDiscount,
  getAvailableVouchers,
  validateVoucherCode,
} from '../../src/api/voucherService.ts';
import { installStorageMocks, mockApiAdapter } from './test-helpers.ts';

test('computeVoucherDiscount calculates percentage cap, fixed discounts, and PayOS 2,000 VND floor', () => {
  const pct = computeVoucherDiscount(
    { discountType: 'PERCENTAGE', discountValue: 20, maxDiscountAmount: 15000, minOrderAmount: 30000 },
    100000,
  );
  assert.equal(pct.isEligible, true);
  assert.equal(pct.discountAmount, 15000);
  assert.equal(pct.finalAmount, 85000);

  const floored = computeVoucherDiscount(
    { discountType: 'FIXED', discountValue: 4000, minOrderAmount: 0 },
    5000,
  );
  assert.equal(floored.isEligible, true);
  assert.equal(floored.discountAmount, 3000);
  assert.equal(floored.finalAmount, 2000);

  const ineligible = computeVoucherDiscount(
    { discountType: 'FIXED', discountValue: 10000, minOrderAmount: 50000 },
    30000,
  );
  assert.equal(ineligible.isEligible, false);
  assert.equal(ineligible.discountAmount, 0);
  assert.equal(ineligible.finalAmount, 30000);
  assert.ok(ineligible.reason);
});

test('getAvailableVouchers and validateVoucherCode invoke expected REST API contracts', async () => {
  const storage = installStorageMocks();
  const mock = mockApiAdapter(apiClient, (req) => {
    if (req.url === '/api/Vouchers/available') {
      return {
        data: {
          success: true,
          message: 'OK',
          data: [{ id: 'v1', code: 'SALE20', title: '20% off', discountType: 'PERCENTAGE', discountValue: 20 }],
        },
      };
    }
    return {
      data: {
        success: true,
        message: 'Valid',
        data: { isValid: true, code: 'SALE20', discountAmount: 10000, finalAmount: 40000 },
      },
    };
  });

  try {
    const list = await getAvailableVouchers(50000);
    assert.equal(list.length, 1);
    assert.equal(list[0].code, 'SALE20');
    assert.equal(mock.calls[0].method, 'GET');
    assert.deepEqual(mock.calls[0].params, { orderAmount: 50000 });

    const validated = await validateVoucherCode('SALE20', 50000, 'st-1', 'M');
    assert.equal(validated.success, true);
    assert.equal(validated.data.discountAmount, 10000);
    assert.equal(mock.calls[1].method, 'POST');
    assert.equal(mock.calls[1].url, '/api/Vouchers/validate');
    assert.deepEqual(mock.calls[1].data, {
      code: 'SALE20',
      orderAmount: 50000,
      stationId: 'st-1',
      size: 'M',
    });
  } finally {
    mock.restore();
    storage.restore();
  }
});
