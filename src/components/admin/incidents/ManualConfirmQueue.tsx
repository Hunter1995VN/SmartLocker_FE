import { useCallback, useEffect, useState } from 'react';
import apiClient from '../../../api/client';
import { useT } from '../../../i18n';

interface PendingReview { id: string; bookingCode: string; stationId: string; lockerId: string }

export default function ManualConfirmQueue() {
  const t = useT();
  const [items, setItems] = useState<PendingReview[]>([]);
  const [selected, setSelected] = useState<PendingReview | null>(null);
  const [photo, setPhoto] = useState('');
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    try { setItems((await apiClient.get<PendingReview[]>('/api/admin/manual-confirm')).data); }
    catch { setMessage(t('Không tải được danh sách chờ duyệt.')); }
  }, [t]);
  useEffect(() => { void refresh(); const timer=window.setInterval(()=>void refresh(),5000); return ()=>clearInterval(timer); }, [refresh]);
  useEffect(() => {
    setPhoto(''); setReason('');
    if (!selected) return;
    let disposed = false;
    let url = '';
    apiClient.get(`/api/admin/manual-confirm/${selected.id}/photo`, { responseType: 'blob' }).then(res => {
      if (disposed) return;
      url = URL.createObjectURL(res.data); setPhoto(url);
    }).catch(() => { if (!disposed) setMessage(t('Không tải được ảnh bằng chứng.')); });
    return () => { disposed = true; if (url) URL.revokeObjectURL(url); };
  }, [selected, t]);
  const approve = async () => {
    if (!selected || !photo || !reason.trim() || busy) return;
    setBusy(true); setMessage('');
    try {
      await apiClient.post(`/api/admin/manual-confirm/${selected.id}/approve`, { reason });
      setSelected(null); setMessage(t('Đã đóng đơn và chuyển tủ sang bảo trì.')); await refresh();
    } catch { setMessage(t('Không duyệt được yêu cầu. Hãy tải lại và kiểm tra trạng thái đơn.')); }
    finally { setBusy(false); }
  };
  return <section className="rounded-2xl border bg-white p-5 space-y-3">
    <div className="flex justify-between"><h2 className="font-bold">{t('Duyệt ảnh khi cảm biến lỗi')}</h2><button onClick={() => void refresh()}>{t('Tải lại')}</button></div>
    <p className="text-sm text-slate-600">{t('Chỉ xác nhận khi đã kiểm tra ảnh và xác minh khách lấy hết đồ. Tủ tiếp tục bị cách ly để sửa cảm biến.')}</p>
    {message && <p role="status">{message}</p>}
    {items.length === 0 && <p>{t('Không có yêu cầu chờ duyệt.')}</p>}
    {items.map(item => <button key={item.id} className="border rounded-lg p-3 mr-2" onClick={() => setSelected(item)}>{item.bookingCode}</button>)}
    {selected && <div className="space-y-3">
      <p>{t('Đơn {bookingCode} · Trạm {stationId} · Tủ {lockerId}', { bookingCode: selected.bookingCode, stationId: selected.stationId, lockerId: selected.lockerId })}</p>
      {photo && <img loading="lazy" decoding="async" src={photo} alt={t('Ảnh khách gửi để xác minh ngăn tủ')} className="max-w-md rounded-lg" />}
      <label className="block">{t('Kết quả kiểm tra và lý do xác nhận')}<textarea className="block border rounded w-full p-2" value={reason} maxLength={500} onChange={e => setReason(e.target.value)} /></label>
      <button className="rounded bg-blue-700 text-white p-3 disabled:opacity-50" disabled={busy || !photo || !reason.trim()} onClick={() => void approve()}>{t('Xác nhận đóng đơn và bảo trì tủ')}</button>
    </div>}
  </section>;
}
