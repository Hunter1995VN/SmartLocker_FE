import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DOOR_ALERT_LANGUAGE_COUNT,
  DOOR_ALERT_MESSAGE_KEYS,
  DOOR_ALERT_STAFF_AFTER_SEC,
  doorAlertRawMessages,
  doorAlertState,
  doorAlertText,
  formatCountdown,
} from '../../src/utils/kioskDoorAlert.ts';

test('no alarm while the door is closed or only open for a short time', () => {
  assert.equal(doorAlertState('CHECK_OUT', 'CLOSED', 600).level, 'none');
  assert.equal(doorAlertState('CHECK_OUT', 'OPEN', 15).level, 'none');
  assert.equal(doorAlertState('CHECK_IN', 'OPEN', 50).level, 'none');
  assert.equal(doorAlertState('CHECK_OUT', 'UNKNOWN', 200).level, 'none');
});

test('pickup alarms after 20s, deposit after 1 minute, beeps every second, staff after 3 minutes', () => {
  const pickup = doorAlertState('CHECK_OUT', 'OPEN', 20);
  assert.equal(pickup.level, 'alarm');
  assert.equal(pickup.secondsToStaff, DOOR_ALERT_STAFF_AFTER_SEC - 20);
  assert.equal(DOOR_ALERT_STAFF_AFTER_SEC, 180);
  assert.equal(pickup.beep, true);
  assert.equal(doorAlertState('CHECK_OUT', 'OPEN', 21).beep, true);
  assert.equal(doorAlertState('CHECK_OUT', 'OPEN', 22).beep, true);
  assert.equal(doorAlertState('CHECK_IN', 'OPEN', 60).level, 'alarm');
  const staff = doorAlertState('CHECK_OUT', 'OPEN', 181);
  assert.equal(staff.level, 'staff');
  assert.equal(staff.secondsToStaff, 0);
  assert.equal(staff.beep, true);
});

test('countdown is shown as m:ss', () => {
  assert.equal(formatCountdown(255), '4:15');
  assert.equal(formatCountdown(5), '0:05');
  assert.equal(formatCountdown(-3), '0:00');
});

test('door alert messages exist for every kiosk language with the same placeholders', () => {
  for (const key of DOOR_ALERT_MESSAGE_KEYS) {
    const variants = doorAlertRawMessages(key);
    assert.equal(variants.length, DOOR_ALERT_LANGUAGE_COUNT, key);
    const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join(',');
    for (const text of variants) {
      assert.ok(text.trim().length > 0, key);
      assert.equal(placeholders(text), placeholders(variants[0]), `${key}: ${text}`);
    }
  }
  assert.equal(doorAlertText('VI')('doorAlertTitle'), 'Vui lòng đóng cửa tủ!');
  assert.ok(doorAlertText('EN')('doorAlertCountdown', { time: '4:15' }).includes('4:15'));
  assert.ok(doorAlertText('VI')('doorAlertUnclosedLocker', { code: 'S-01' }).includes('S-01'));
});
