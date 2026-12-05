import test from 'node:test';
import assert from 'node:assert/strict';
import { bookingQuote, type SizePricing } from '../../src/utils/bookingQuote.ts';

const POLICIES: SizePricing[] = [
  { size: 'S', pricePerBlock: 15000, blockHours: 1, minHours: 1, maxHours: 72 },
  { size: 'M', pricePerBlock: 40000, blockHours: 2, minHours: 2, maxHours: 48 },
  { size: 'L', pricePerBlock: 35000, blockHours: 1, minHours: 1, maxHours: 24 },
];

test('bookingQuote calculates exact block pricing and rounds partial blocks upward', () => {
  assert.equal(bookingQuote(POLICIES, 'S', 3), 45000);
  assert.equal(bookingQuote(POLICIES, 'S', 1.5), 30000);
  assert.equal(bookingQuote(POLICIES, 'M', 2.5), 80000); // ceil(2.5 / 2) = 2 blocks * 40,000
  assert.equal(bookingQuote(POLICIES, 'L', 4), 140000);
});

test('bookingQuote rejects invalid sizes, hours outside min/max bounds, and non-finite inputs', () => {
  assert.equal(bookingQuote(undefined, 'S', 2), null);
  assert.equal(bookingQuote(POLICIES, null, 2), null);
  assert.equal(bookingQuote(POLICIES, 'XL', 2), null);
  assert.equal(bookingQuote(POLICIES, 'M', 1), null); // < minHours (2)
  assert.equal(bookingQuote(POLICIES, 'L', 25), null); // > maxHours (24)
  assert.equal(bookingQuote(POLICIES, 'S', 0), null);
  assert.equal(bookingQuote(POLICIES, 'S', -2), null);
  assert.equal(bookingQuote(POLICIES, 'S', Number.NaN), null);
  assert.equal(bookingQuote(POLICIES, 'S', Number.POSITIVE_INFINITY), null);

  const badPolicy: SizePricing[] = [
    { size: 'S', pricePerBlock: -100, blockHours: 1, minHours: 1, maxHours: 10 },
  ];
  assert.equal(bookingQuote(badPolicy, 'S', 2), null);
});
