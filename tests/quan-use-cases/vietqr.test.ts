import test from 'node:test';
import assert from 'node:assert/strict';
import { buildVietQrPayload, crc16Ccitt, toTransferText, maskAccount, findBankByBin } from '../../src/utils/vietQr.ts';

test('CRC-16/CCITT-FALSE matches the standard check value', () => {
  assert.equal(crc16Ccitt('123456789'), '29B1');
});

test('VietQR payload carries bank BIN, account, amount, VND, VN and a valid CRC', () => {
  const payload = buildVietQrPayload({
    bankBin: '970436',
    accountNumber: '1234567890',
    amount: 60000,
    description: 'Hoàn tiền BK-20261206-1234',
  });

  assert.ok(payload.startsWith('000201010212'), 'dynamic QR header');
  assert.ok(payload.includes('0010A000000727'), 'NAPAS GUID');
  assert.ok(payload.includes('0006970436'), 'bank BIN');
  assert.ok(payload.includes('01101234567890'), 'account number');
  assert.ok(payload.includes('0208QRIBFTTA'), 'transfer-to-account service');
  assert.ok(payload.includes('5303704'), 'currency VND');
  assert.ok(payload.includes('540560000'), 'amount');
  assert.ok(payload.includes('5802VN'), 'country');
  assert.ok(payload.includes('HOAN TIEN BK-20261206-1234'), 'transfer note without accents');

  const body = payload.slice(0, -4);
  assert.ok(body.endsWith('6304'));
  assert.equal(payload.slice(-4), crc16Ccitt(body));
});

test('VietQR without amount is a static QR and rejects malformed input', () => {
  assert.ok(buildVietQrPayload({ bankBin: '970422', accountNumber: '0901234567' }).startsWith('000201010211'));
  assert.throws(() => buildVietQrPayload({ bankBin: '97042', accountNumber: '0901234567' }));
  assert.throws(() => buildVietQrPayload({ bankBin: '970422', accountNumber: '12AB' }));
});

test('transfer text, masking and bank lookup helpers', () => {
  assert.equal(toTransferText('  Trần   Thị Đẹp! '), 'TRAN THI DEP');
  assert.equal(maskAccount('1234567890'), '••••7890');
  assert.equal(findBankByBin('970436')?.shortName, 'Vietcombank');
});
