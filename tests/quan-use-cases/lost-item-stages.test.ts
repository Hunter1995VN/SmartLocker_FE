import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LOST_ITEM_STAGE_INFO,
  LOST_ITEM_PROGRESS_STEPS,
  formatPickupCode,
  lostItemProgressIndex,
  lostItemStageInfo,
  normalizeHandoverInput,
} from '../../src/utils/lostItemStages.ts';

test('every backend stage has a label and badge style', () => {
  const stages = [
    'SUBMITTED', 'SEARCHING', 'FOUND_AWAITING_CUSTOMER', 'AWAITING_LOCKER_STOW', 'AWAITING_PICKUP_LOCKER',
    'AWAITING_PICKUP_COUNTER', 'RETURNED', 'NOT_FOUND', 'MOVED_TO_ABANDONED', 'DISPOSED', 'COUNTER_EXPIRED',
  ];
  for (const stage of stages) {
    const info = lostItemStageInfo(stage);
    assert.ok(info, stage);
    assert.ok(info.label.length > 0);
  }
  assert.equal(Object.keys(LOST_ITEM_STAGE_INFO).length, stages.length);
  assert.equal(lostItemStageInfo('UNKNOWN'), null);
});

test('progress index walks the customer timeline in order', () => {
  assert.equal(LOST_ITEM_PROGRESS_STEPS.length, 5);
  assert.equal(lostItemProgressIndex('SUBMITTED'), 0);
  assert.equal(lostItemProgressIndex('SEARCHING'), 1);
  assert.equal(lostItemProgressIndex('FOUND_AWAITING_CUSTOMER'), 2);
  assert.equal(lostItemProgressIndex('AWAITING_PICKUP_LOCKER'), 3);
  assert.equal(lostItemProgressIndex('AWAITING_PICKUP_COUNTER'), 3);
  assert.equal(lostItemProgressIndex('RETURNED'), 4);
  assert.equal(lostItemProgressIndex('NOT_FOUND'), -1);
  assert.equal(lostItemProgressIndex('DISPOSED'), -1);
});

test('pickup codes are grouped for reading aloud and handover input keeps 6 digits', () => {
  assert.equal(formatPickupCode('12345678'), '1234 5678');
  assert.equal(formatPickupCode('123456'), '123 456');
  assert.equal(formatPickupCode(null), '');
  assert.equal(normalizeHandoverInput('12 3-45 678'), '123456');
});
