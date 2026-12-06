import React from 'react';
import { Landmark } from 'lucide-react';
import { VIETQR_BANKS, findBankByBin, toTransferText } from '../../utils/vietQr';
import type { RefundDestinationInput } from '../../api/bookingService';
import { useT } from '../../i18n';

export const emptyRefundAccount = (): RefundDestinationInput => ({
  bankBin: '',
  bankName: '',
  accountNumber: '',
  accountHolder: '',
  saveForNextTime: true,
});

/** Kiểm tra phía trình duyệt (backend kiểm tra lại). Trả về thông báo lỗi hoặc null nếu hợp lệ. */
export function validateRefundAccount(value: RefundDestinationInput): string | null {
  if (!/^\d{6}$/.test(value.bankBin)) return 'Vui lòng chọn ngân hàng nhận tiền.';
  const account = value.accountNumber.replace(/[\s.-]/g, '');
  if (!/^\d{6,19}$/.test(account)) return 'Số tài khoản phải gồm 6–19 chữ số.';
  const holder = toTransferText(value.accountHolder, 70).replace(/-/g, ' ').trim();
  if (holder.length < 2 || !/^[A-Z ]+$/.test(holder)) return 'Tên chủ tài khoản chỉ gồm chữ cái (viết không dấu), 2–70 ký tự.';
  return null;
}

/** Chuẩn hóa trước khi gửi: bỏ khoảng trắng trong số tài khoản, tên in hoa không dấu. */
export function normalizeRefundAccount(value: RefundDestinationInput): RefundDestinationInput {
  return {
    ...value,
    accountNumber: value.accountNumber.replace(/[\s.-]/g, ''),
    accountHolder: toTransferText(value.accountHolder, 70).replace(/-/g, ' ').trim(),
  };
}

interface RefundAccountFormProps {
  value: RefundDestinationInput;
  onChange: (next: RefundDestinationInput) => void;
  disabled?: boolean;
  idPrefix?: string;
}

/** Ô nhập tài khoản ngân hàng nhận tiền hoàn (dùng khi hủy đơn và khi bổ sung sau). */
export const RefundAccountForm: React.FC<RefundAccountFormProps> = ({ value, onChange, disabled, idPrefix = 'refund' }) => {
  const t = useT();
  const inputCls =
    'w-full h-10 px-3 bg-white border border-outline-variant/60 rounded-xl text-sm text-on-surface focus:ring-2 focus:ring-primary-container focus:outline-none disabled:opacity-60';

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-xs font-bold text-on-surface">
        <Landmark className="w-4 h-4 text-primary" />
        <span>{t('Tài khoản nhận tiền hoàn')}</span>
      </div>

      <div>
        <label htmlFor={`${idPrefix}-bank`} className="block text-xs font-semibold text-secondary mb-1">
          {t('Ngân hàng')} <span className="text-rose-500">*</span>
        </label>
        <select
          id={`${idPrefix}-bank`}
          value={value.bankBin}
          disabled={disabled}
          onChange={(e) => {
            const bank = findBankByBin(e.target.value);
            onChange({ ...value, bankBin: e.target.value, bankName: bank?.shortName ?? '' });
          }}
          className={`${inputCls} cursor-pointer`}
        >
          <option value="">{t('Chọn ngân hàng')}</option>
          {VIETQR_BANKS.map((b) => (
            <option key={b.bin} value={b.bin}>
              {b.shortName} — {b.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${idPrefix}-account`} className="block text-xs font-semibold text-secondary mb-1">
            {t('Số tài khoản')} <span className="text-rose-500">*</span>
          </label>
          <input
            id={`${idPrefix}-account`}
            inputMode="numeric"
            autoComplete="off"
            value={value.accountNumber}
            disabled={disabled}
            onChange={(e) => onChange({ ...value, accountNumber: e.target.value })}
            placeholder="0123456789"
            className={`${inputCls} font-mono`}
          />
        </div>
        <div>
          <label htmlFor={`${idPrefix}-holder`} className="block text-xs font-semibold text-secondary mb-1">
            {t('Tên chủ tài khoản')} <span className="text-rose-500">*</span>
          </label>
          <input
            id={`${idPrefix}-holder`}
            autoComplete="off"
            value={value.accountHolder}
            disabled={disabled}
            onChange={(e) => onChange({ ...value, accountHolder: e.target.value })}
            onBlur={() => onChange({ ...value, accountHolder: toTransferText(value.accountHolder, 70).replace(/-/g, ' ').trim() })}
            placeholder="NGUYEN VAN A"
            className={`${inputCls} uppercase`}
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-xs text-secondary cursor-pointer select-none">
        <input
          type="checkbox"
          checked={!!value.saveForNextTime}
          disabled={disabled}
          onChange={(e) => onChange({ ...value, saveForNextTime: e.target.checked })}
          className="w-4 h-4 accent-primary"
        />
        <span>{t('Lưu tài khoản này cho lần hủy sau')}</span>
      </label>
    </div>
  );
};

export default RefundAccountForm;
