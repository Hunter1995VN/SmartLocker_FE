/**
 * Tạo chuỗi mã VietQR (chuẩn EMVCo / NAPAS 247) để chuyển khoản tới một tài khoản ngân hàng.
 * Dùng cho bước hoàn tiền thủ công: admin quét mã bằng app ngân hàng, số tiền và nội dung đã điền sẵn.
 * Tự sinh trên trình duyệt (không gọi dịch vụ ngoài).
 */

export interface VietQrBank {
  bin: string;
  shortName: string;
  name: string;
}

/** Danh sách ngân hàng phổ biến theo mã BIN NAPAS (dùng cho ô chọn ngân hàng nhận hoàn tiền). */
export const VIETQR_BANKS: VietQrBank[] = [
  { bin: '970436', shortName: 'Vietcombank', name: 'Ngân hàng TMCP Ngoại thương Việt Nam' },
  { bin: '970415', shortName: 'VietinBank', name: 'Ngân hàng TMCP Công thương Việt Nam' },
  { bin: '970418', shortName: 'BIDV', name: 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam' },
  { bin: '970405', shortName: 'Agribank', name: 'Ngân hàng Nông nghiệp và Phát triển Nông thôn' },
  { bin: '970422', shortName: 'MB Bank', name: 'Ngân hàng TMCP Quân đội' },
  { bin: '970407', shortName: 'Techcombank', name: 'Ngân hàng TMCP Kỹ thương Việt Nam' },
  { bin: '970416', shortName: 'ACB', name: 'Ngân hàng TMCP Á Châu' },
  { bin: '970432', shortName: 'VPBank', name: 'Ngân hàng TMCP Việt Nam Thịnh Vượng' },
  { bin: '970423', shortName: 'TPBank', name: 'Ngân hàng TMCP Tiên Phong' },
  { bin: '970403', shortName: 'Sacombank', name: 'Ngân hàng TMCP Sài Gòn Thương Tín' },
  { bin: '970437', shortName: 'HDBank', name: 'Ngân hàng TMCP Phát triển TP.HCM' },
  { bin: '970441', shortName: 'VIB', name: 'Ngân hàng TMCP Quốc tế Việt Nam' },
  { bin: '970443', shortName: 'SHB', name: 'Ngân hàng TMCP Sài Gòn – Hà Nội' },
  { bin: '970431', shortName: 'Eximbank', name: 'Ngân hàng TMCP Xuất Nhập khẩu Việt Nam' },
  { bin: '970426', shortName: 'MSB', name: 'Ngân hàng TMCP Hàng Hải Việt Nam' },
  { bin: '970448', shortName: 'OCB', name: 'Ngân hàng TMCP Phương Đông' },
  { bin: '970440', shortName: 'SeABank', name: 'Ngân hàng TMCP Đông Nam Á' },
  { bin: '970449', shortName: 'LPBank', name: 'Ngân hàng TMCP Lộc Phát Việt Nam' },
  { bin: '970428', shortName: 'Nam A Bank', name: 'Ngân hàng TMCP Nam Á' },
  { bin: '970409', shortName: 'Bac A Bank', name: 'Ngân hàng TMCP Bắc Á' },
  { bin: '970412', shortName: 'PVcomBank', name: 'Ngân hàng TMCP Đại chúng Việt Nam' },
  { bin: '970425', shortName: 'ABBANK', name: 'Ngân hàng TMCP An Bình' },
  { bin: '970427', shortName: 'VietABank', name: 'Ngân hàng TMCP Việt Á' },
  { bin: '970454', shortName: 'BVBank', name: 'Ngân hàng TMCP Bản Việt' },
  { bin: '970452', shortName: 'KienlongBank', name: 'Ngân hàng TMCP Kiên Long' },
  { bin: '970419', shortName: 'NCB', name: 'Ngân hàng TMCP Quốc Dân' },
  { bin: '970433', shortName: 'VietBank', name: 'Ngân hàng TMCP Việt Nam Thương Tín' },
  { bin: '970438', shortName: 'BaoViet Bank', name: 'Ngân hàng TMCP Bảo Việt' },
  { bin: '970430', shortName: 'PGBank', name: 'Ngân hàng TMCP Thịnh vượng và Phát triển' },
  { bin: '970400', shortName: 'Saigonbank', name: 'Ngân hàng TMCP Sài Gòn Công Thương' },
];

export const findBankByBin = (bin?: string | null): VietQrBank | undefined =>
  VIETQR_BANKS.find((b) => b.bin === bin);

/** CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF) — checksum bắt buộc của mã EMVCo. */
export function crc16Ccitt(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

const tlv = (id: string, value: string) => `${id}${String(value.length).padStart(2, '0')}${value}`;

/** Bỏ dấu và ký tự đặc biệt: nội dung chuyển khoản chỉ gồm A–Z, 0–9, khoảng trắng và gạch ngang. */
export function toTransferText(value: string, maxLength = 50): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toUpperCase()
    .replace(/[^A-Z0-9 -]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export interface VietQrInput {
  bankBin: string;
  accountNumber: string;
  amount?: number;
  description?: string;
}

/** Tạo chuỗi VietQR. Có số tiền thì là mã động (12), không có số tiền là mã tĩnh (11). */
export function buildVietQrPayload({ bankBin, accountNumber, amount, description }: VietQrInput): string {
  if (!/^\d{6}$/.test(bankBin)) throw new Error('Mã BIN ngân hàng phải gồm 6 chữ số.');
  if (!/^\d{6,19}$/.test(accountNumber)) throw new Error('Số tài khoản phải gồm 6–19 chữ số.');
  const roundedAmount = amount && amount > 0 ? Math.round(amount) : 0;

  const beneficiary = tlv('00', bankBin) + tlv('01', accountNumber);
  const merchantInfo = tlv('00', 'A000000727') + tlv('01', beneficiary) + tlv('02', 'QRIBFTTA');
  const note = description ? toTransferText(description) : '';

  const body =
    tlv('00', '01') +
    tlv('01', roundedAmount > 0 ? '12' : '11') +
    tlv('38', merchantInfo) +
    tlv('53', '704') +
    (roundedAmount > 0 ? tlv('54', String(roundedAmount)) : '') +
    tlv('58', 'VN') +
    (note ? tlv('62', tlv('08', note)) : '') +
    '6304';
  return body + crc16Ccitt(body);
}

/** Che số tài khoản, chỉ giữ 4 số cuối. */
export const maskAccount = (account?: string | null) =>
  account ? `••••${account.slice(-4)}` : '';
