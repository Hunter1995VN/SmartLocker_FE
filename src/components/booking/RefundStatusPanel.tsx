import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, Landmark, RefreshCw, XCircle, AlertTriangle, Send } from 'lucide-react';
import {
  getRefundStatus,
  getSavedRefundAccount,
  submitRefundDestination,
  type CustomerRefundStatusDto,
  type RefundDestinationInput,
  type RefundStage,
} from '../../api/bookingService';
import { RefundAccountForm, emptyRefundAccount, normalizeRefundAccount, validateRefundAccount } from './RefundAccountForm';
import { parseServerTime } from '../../utils/serverTime';
import { useT } from '../../i18n';

const STEPS: { stage: RefundStage; label: string }[] = [
  { stage: 'AWAITING_APPROVAL', label: 'Chờ duyệt' },
  { stage: 'AWAITING_TRANSFER', label: 'Đang chuyển khoản' },
  { stage: 'TRANSFERRED', label: 'Đã hoàn tiền' },
];

const stepIndex = (stage: RefundStage) =>
  stage === 'TRANSFERRED' ? 2 : stage === 'AWAITING_TRANSFER' ? 1 : stage === 'AWAITING_APPROVAL' ? 0 : -1;

/** Tình trạng hoàn tiền của đơn đã hủy, kèm form khai báo/bổ sung tài khoản nhận tiền. */
export const RefundStatusPanel: React.FC<{ bookingId: string }> = ({ bookingId }) => {
  const t = useT();
  const [refund, setRefund] = useState<CustomerRefundStatusDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<RefundDestinationInput>(emptyRefundAccount());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const formatVnd = (val: number) => new Intl.NumberFormat('vi-VN').format(Math.round(val)) + ' VND';

  const load = useCallback(async () => {
    try {
      const res = await getRefundStatus(bookingId);
      setRefund(res.success ? res.data ?? null : null);
      if (res.success && res.data?.stage === 'AWAITING_INFO') setEditing(true);
    } catch {
      setRefund(null);
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => { void load(); }, [load]);

  // Điền sẵn tài khoản đã lưu khi mở form
  useEffect(() => {
    if (!editing) return;
    let alive = true;
    getSavedRefundAccount()
      .then((res) => {
        if (alive && res.success && res.data) setForm((f) => (f.accountNumber ? f : { ...res.data!, saveForNextTime: true }));
      })
      .catch(() => undefined);
    return () => { alive = false; };
  }, [editing]);

  if (loading || !refund) return null;

  const handleSubmit = async () => {
    const problem = validateRefundAccount(form);
    if (problem) { setError(t(problem)); return; }
    setSaving(true);
    setError(null);
    try {
      const res = await submitRefundDestination(bookingId, normalizeRefundAccount(form));
      if (res.success && res.data) {
        setRefund(res.data);
        setEditing(false);
        setNotice(t('Đã lưu tài khoản nhận tiền. Yêu cầu hoàn tiền đang chờ duyệt.'));
      } else {
        setError(res.message ? t(res.message) : t('Không lưu được tài khoản nhận tiền.'));
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } }).response?.data?.message;
      setError(msg ? t(msg) : t('Không lưu được tài khoản nhận tiền.'));
    } finally {
      setSaving(false);
    }
  };

  const current = stepIndex(refund.stage);
  const isRejected = refund.stage === 'REJECTED';

  return (
    <section className="bg-white rounded-2xl border border-outline-variant/40 shadow-sm p-5 sm:p-6 space-y-4" aria-labelledby="refund-panel-title">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <h2 id="refund-panel-title" className="text-base font-bold text-on-surface">{t('Hoàn tiền đơn đã hủy')}</h2>
            <p className="text-sm text-secondary">
              {t('Số tiền hoàn')}: <strong className="text-on-surface">{formatVnd(refund.amount)}</strong>
            </p>
          </div>
        </div>
        <button type="button" onClick={() => void load()} aria-label={t('Làm mới')}
          className="p-2 rounded-lg text-secondary hover:bg-surface-container-low cursor-pointer">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {isRejected ? (
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 flex gap-2">
          <XCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{t('Yêu cầu hoàn tiền không được duyệt.')} {refund.adminNote && <>{t('Lý do')}: {refund.adminNote}</>}</span>
        </div>
      ) : (
        <ol className="grid grid-cols-3 gap-2" aria-label={t('Tiến trình hoàn tiền')}>
          {STEPS.map((step, i) => {
            const done = current > i || refund.stage === 'TRANSFERRED';
            const active = current === i && refund.stage !== 'TRANSFERRED';
            return (
              <li key={step.stage}
                className={`rounded-xl border px-2.5 py-2 text-xs font-semibold flex items-center gap-1.5 ${
                  done ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : active ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
                {done ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <Clock className="w-3.5 h-3.5 shrink-0" />}
                <span>{t(step.label)}</span>
              </li>
            );
          })}
        </ol>
      )}

      {refund.stage === 'AWAITING_INFO' && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 flex gap-2">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
          <span>
            {t('Vui lòng khai báo tài khoản ngân hàng để SmartLocker chuyển khoản hoàn tiền.')}
            {refund.adminNote && <> {t('Ghi chú từ bộ phận vận hành')}: <strong>{refund.adminNote}</strong></>}
          </span>
        </div>
      )}

      {refund.stage === 'TRANSFERRED' && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 space-y-0.5">
          <p className="font-semibold">{t('SmartLocker đã chuyển khoản hoàn tiền.')}</p>
          {refund.transferReference && <p>{t('Mã giao dịch')}: <span className="font-mono font-bold">{refund.transferReference}</span></p>}
          {refund.transferredAt && (
            <p>{t('Thời gian')}: {new Date(parseServerTime(refund.transferredAt)).toLocaleString('vi-VN')}</p>
          )}
        </div>
      )}

      {notice && <p role="status" className="text-sm text-emerald-700 font-medium">{notice}</p>}

      {!editing && refund.accountNumberMasked && (
        <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/30 text-sm flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-secondary">{t('Tài khoản nhận tiền')}</p>
            <p className="font-semibold text-on-surface">
              {refund.bankName} · <span className="font-mono">{refund.accountNumberMasked}</span> · {refund.accountHolder}
            </p>
          </div>
          {refund.canEditDestination && (
            <button type="button" onClick={() => { setEditing(true); setNotice(null); }}
              className="px-3 py-1.5 rounded-lg border border-outline-variant/60 text-xs font-bold text-primary hover:bg-white cursor-pointer">
              {t('Đổi tài khoản')}
            </button>
          )}
        </div>
      )}

      {editing && refund.canEditDestination && (
        <div className="space-y-3 pt-1">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">{error}</div>
          )}
          <RefundAccountForm value={form} onChange={setForm} disabled={saving} idPrefix="refund-panel" />
          <div className="flex justify-end gap-2">
            {refund.accountNumberMasked && (
              <button type="button" onClick={() => { setEditing(false); setError(null); }} disabled={saving}
                className="px-4 py-2 rounded-xl border border-outline-variant/60 text-xs font-semibold cursor-pointer disabled:opacity-50">
                {t('Hủy')}
              </button>
            )}
            <button type="button" onClick={() => void handleSubmit()} disabled={saving}
              className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
              {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>{t('Gửi thông tin nhận tiền')}</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

export default RefundStatusPanel;
