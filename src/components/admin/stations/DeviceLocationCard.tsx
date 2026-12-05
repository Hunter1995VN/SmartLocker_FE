/**
 * Vị trí tủ theo router Wi-Fi mà ESP32 đang kết nối.
 * Backend tra BSSID trong bảng router đã đăng ký để ra tọa độ; offline thì đây là vị trí cuối cùng đã biết.
 */
import { useEffect, useState } from 'react';
import { MapPin, WifiOff, Wifi, AlertTriangle, HelpCircle } from 'lucide-react';
import adminStationService, { type IoTDeviceDto, type StationAdminDetailDto } from '../../../api/adminStationService';
import { useLanguage, useT } from '../../../i18n';

interface DeviceLocationCardProps {
    device: IoTDeviceDto;
    /** Gọi sau khi đăng ký router thành công để cha tải lại vị trí. */
    onRegistered?: () => void;
}

/** Backend trả UTC không có "Z" -> thêm Z để trình duyệt không hiểu nhầm là giờ local. */
function formatApiDateTime(value: string | null | undefined, locale: string): string {
    if (!value) return '—';
    const iso = /[zZ]$|[+-]\d{2}:?\d{2}$/.test(value) ? value : `${value}Z`;
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString(locale);
}

/**
 * Điền tọa độ từ vị trí hiện tại của thiết bị đang mở trang này (GPS/WiFi của điện thoại hoặc trình duyệt).
 * Chỉ điền vào hai ô, không tự gửi; admin kiểm tra rồi mới bấm lưu.
 */
function fillFromCurrentLocation(
    setLat: (v: string) => void, setLng: (v: string) => void, setMsg: (v: string | null) => void,
    setBusy: (v: boolean) => void,
    t: ReturnType<typeof useT>,
) {
    if (!navigator.geolocation) { setMsg(t('Trình duyệt không hỗ trợ lấy vị trí.')); return; }
    setBusy(true);
    setMsg(t('Đang lấy vị trí hiện tại...'));
    navigator.geolocation.getCurrentPosition(
        pos => {
            setLat(pos.coords.latitude.toFixed(6));
            setLng(pos.coords.longitude.toFixed(6));
            const acc = Math.round(pos.coords.accuracy);
            setMsg(acc > 200
                ? t('Đã điền vị trí hiện tại (sai số ~{acc} m). Sai số lớn: dùng điện thoại có GPS hoặc nhập tay sẽ chính xác hơn. Hãy kiểm tra rồi bấm lưu.', { acc })
                : t('Đã điền vị trí hiện tại (sai số ~{acc} m). Hãy kiểm tra rồi bấm lưu.', { acc }));
            setBusy(false);
        },
        err => {
            setMsg(err.code === err.PERMISSION_DENIED
                ? t('Trình duyệt đang chặn quyền vị trí. Bấm biểu tượng ổ khóa cạnh địa chỉ để cho phép rồi thử lại.')
                : t('Không lấy được vị trí. Thử lại hoặc nhập tay.'));
            setBusy(false);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
}

export default function DeviceLocationCard({ device, onRegistered }: DeviceLocationCardProps) {
    const t = useT();
    const { lang } = useLanguage();
    const locale = lang === 'EN' ? 'en-US' : 'vi-VN';
    const [locating, setLocating] = useState(false);
    const [name, setName] = useState('');
    const [latText, setLatText] = useState('');
    const [lngText, setLngText] = useState('');
    const [saving, setSaving] = useState(false);
    const [formMsg, setFormMsg] = useState<string | null>(null);
    const [stations, setStations] = useState<StationAdminDetailDto[]>([]);
    const [stationId, setStationId] = useState('');

    // Đăng ký tay luôn dùng được và ghi đè vị trí tự động; ẩn khi router đã được đăng ký.
    const needsRegistration = !!device.lastBssid && device.locationSource !== 'ROUTER';
    useEffect(() => {
        if (!needsRegistration) return;
        let alive = true;
        adminStationService.getStations()
            .then(res => { if (alive && res.success && res.data) setStations(res.data); })
            .catch(() => { /* form vẫn dùng được nếu nhập tay */ });
        return () => { alive = false; };
    }, [needsRegistration]);

    const handleStationChange = (id: string) => {
        setStationId(id);
        const st = stations.find(s => s.id === id);
        if (st) { // gợi ý tên theo trạm; admin vẫn sửa được
            if (!name.trim()) setName(st.name);
            // Tọa độ trạm hiện tại của thiết bị (nhất là trạm di động) có thể chỉ là số tạm, không phải vị trí router.
            // Chỉ gợi ý tọa độ khi chọn một trạm khác với trạm đang chứa tủ.
            if (st.id !== device.stationId) {
                setLatText(String(st.latitude));
                setLngText(String(st.longitude));
            }
        }
    };

    // Sửa tọa độ của router đã đăng ký (khi đăng ký nhầm hoặc router được dời chỗ).
    const [editLat, setEditLat] = useState('');
    const [editLng, setEditLng] = useState('');
    const [editMsg, setEditMsg] = useState<string | null>(null);
    const [editSaving, setEditSaving] = useState(false);
    const isRegisteredRouter = device.locationSource === 'ROUTER' && !!device.lastBssid;

    const handleSaveCoordinates = async () => {
        const latitude = Number(editLat.replace(',', '.'));
        const longitude = Number(editLng.replace(',', '.'));
        if (!editLat.trim() || !editLng.trim() || Number.isNaN(latitude) || Number.isNaN(longitude)) {
            setEditMsg(t('Nhập vĩ độ và kinh độ hợp lệ (copy từ Google Maps).'));
            return;
        }
        setEditSaving(true);
        setEditMsg(null);
        try {
            const list = await adminStationService.listWifiAccessPoints();
            const ap = list.data?.find(a => a.bssid.toUpperCase() === device.lastBssid?.toUpperCase());
            if (!ap) { setEditMsg(t('Không tìm thấy router đã đăng ký.')); return; }
            const res = await adminStationService.updateWifiAccessPoint(ap.id, {
                bssid: ap.bssid, name: ap.name, latitude, longitude, stationId: ap.stationId,
            });
            setEditMsg(res.success
                ? t('Đã lưu tọa độ. Vị trí và ghim trạm di động sẽ cập nhật ở heartbeat kế tiếp (tối đa 30 giây).')
                : (res.message || t('Không lưu được tọa độ.')));
            if (res.success) onRegistered?.();
        } catch (err: unknown) {
            const e = err as { response?: { data?: { message?: string } } };
            setEditMsg(e?.response?.data?.message || t('Lỗi kết nối khi lưu tọa độ.'));
        } finally {
            setEditSaving(false);
        }
    };

    const handleRegister = async () => {
        const latitude = Number(latText.replace(',', '.'));
        const longitude = Number(lngText.replace(',', '.'));
        if (!device.lastBssid || !stationId || !name.trim() || !latText.trim() || !lngText.trim()
            || Number.isNaN(latitude) || Number.isNaN(longitude)) {
            setFormMsg(t('Chọn trạm đặt tủ, nhập tên địa điểm và tọa độ hợp lệ.'));
            return;
        }
        setSaving(true);
        setFormMsg(null);
        try {
            const res = await adminStationService.registerWifiAccessPoint({
                bssid: device.lastBssid, name: name.trim(), latitude, longitude, stationId,
            });
            if (res.success) {
                setFormMsg(t('Đã đăng ký router. Vị trí sẽ cập nhật ở heartbeat kế tiếp (tối đa 30 giây).'));
                onRegistered?.();
            } else {
                setFormMsg(res.message || t('Không đăng ký được router.'));
            }
        } catch (err: unknown) {
            const e = err as { response?: { data?: { message?: string } } };
            setFormMsg(e?.response?.data?.message || t('Lỗi kết nối khi đăng ký router.'));
        } finally {
            setSaving(false);
        }
    };

    const online = device.connectivityStatus === 'ONLINE';
    const lat = device.locationLatitude;
    const lng = device.locationLongitude;
    const hasLocation = typeof lat === 'number' && typeof lng === 'number';
    const hasRouter = !!device.lastBssid;

    // Khung nhúng Google Maps (không cần API key); OpenStreetMap embed hay bị trình duyệt chặn ("Kết nối đã được đặt lại").
    const mapSrc = hasLocation ? `https://maps.google.com/maps?q=${lat},${lng}&z=17&output=embed` : null;

    return (
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/60"><MapPin className="w-4 h-4" /></span>
                    <div>
                        <h3 className="text-sm font-bold text-slate-900">{t('Vị trí tủ (theo router Wi-Fi)')}</h3>
                        <p className="text-xs text-slate-500">
                            {hasLocation
                                ? `${device.locationName ?? ''} · ${device.locationSource === 'AUTO'
                                    ? `${t('tự động theo WiFi')}${device.locationAccuracyMeters ? ` ${t('(sai số ~{m} m)', { m: device.locationAccuracyMeters })}` : ''}`
                                    : t('router đã đăng ký')}`
                                : hasRouter ? t('Chưa xác định được vị trí — hãy đăng ký router bên dưới') : t('Chưa nhận thông tin router từ ESP32')}
                        </p>
                    </div>
                </div>
                <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full border ${
                    online ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}>
                    {online ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                    {online ? t('Trực tuyến') : t('Mất kết nối — vị trí cuối cùng đã biết')}
                </span>
            </div>

            {device.locationChangedWhileOffline && (
                <div role="alert" className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>{t('Tủ vừa kết nối lại qua một router khác với trước khi mất kết nối. Hãy kiểm tra xem tủ có bị dời chỗ không.')}</span>
                </div>
            )}

            {mapSrc ? (
                <iframe
                    title={t('Vị trí tủ')}
                    src={mapSrc}
                    loading="lazy"
                    className={`w-full h-56 rounded-xl border border-slate-200 ${online ? '' : 'grayscale opacity-80'}`}
                />
            ) : (
                <div className="flex items-center gap-2 h-24 justify-center rounded-xl bg-slate-50 border border-dashed border-slate-300 text-slate-500 text-xs">
                    <HelpCircle className="w-4 h-4" />
                    {hasRouter ? t('Đăng ký BSSID bên dưới trong danh sách router để hiện vị trí.') : t('Cần nạp firmware mới để gửi BSSID.')}
                </div>
            )}

            {isRegisteredRouter && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <p className="text-xs font-semibold text-slate-700">{t('Sửa tọa độ router này ({bssid})', { bssid: device.lastBssid ?? '' })}</p>
                    <p className="text-xs text-slate-500">
                        {t('Trên Google Maps bấm chuột phải đúng chỗ router, sao chép vĩ độ, kinh độ rồi dán vào hai ô. Trạm di động sẽ đi theo tọa độ này.')}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input value={editLat} onChange={e => setEditLat(e.target.value)} placeholder={t('Vĩ độ, vd 16.0439')}
                            aria-label={t('Vĩ độ router')} inputMode="decimal" className="px-3 py-2 text-xs rounded-lg border border-slate-300" />
                        <input value={editLng} onChange={e => setEditLng(e.target.value)} placeholder={t('Kinh độ, vd 108.1993')}
                            aria-label={t('Kinh độ router')} inputMode="decimal" className="px-3 py-2 text-xs rounded-lg border border-slate-300" />
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <button type="button" disabled={locating}
                            onClick={() => fillFromCurrentLocation(setEditLat, setEditLng, setEditMsg, setLocating, t)}
                            className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 bg-white text-slate-700 disabled:opacity-60">
                            {t('Dùng vị trí hiện tại của tôi')}
                        </button>
                        <button type="button" onClick={handleSaveCoordinates} disabled={editSaving}
                            className="px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-600 text-white disabled:opacity-60">
                            {editSaving ? t('Đang lưu...') : t('Lưu tọa độ')}
                        </button>
                        {editMsg && <span className="text-xs text-slate-600" role="status">{editMsg}</span>}
                    </div>
                </div>
            )}

            {needsRegistration && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <p className="text-xs font-semibold text-slate-700">
                        {hasLocation
                            ? t('Ghi đè vị trí tự động bằng cách đăng ký router này ({bssid})', { bssid: device.lastBssid ?? '' })
                            : t('Đăng ký router này ({bssid})', { bssid: device.lastBssid ?? '' })}
                    </p>
                    <p className="text-xs text-slate-500">
                        {t('Chọn trạm mà router này phục vụ. Tủ nối vào router sẽ thuộc trạm đó, và khách đặt được tủ ở đó (tủ đang có đơn đặt chỗ thì không bị chuyển trạm).')}
                    </p>
                    <select value={stationId} onChange={e => handleStationChange(e.target.value)} aria-label={t('Trạm đặt tủ')}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white">
                        <option value="">{t('— Chọn trạm đặt tủ —')}</option>
                        {stations.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input value={name} onChange={e => setName(e.target.value)} placeholder={t('Tên địa điểm')}
                            aria-label={t('Tên địa điểm')} className="px-3 py-2 text-xs rounded-lg border border-slate-300" />
                        <input value={latText} onChange={e => setLatText(e.target.value)} placeholder={t('Vĩ độ, vd 16.0439')}
                            aria-label={t('Vĩ độ')} inputMode="decimal" className="px-3 py-2 text-xs rounded-lg border border-slate-300" />
                        <input value={lngText} onChange={e => setLngText(e.target.value)} placeholder={t('Kinh độ, vd 108.1993')}
                            aria-label={t('Kinh độ')} inputMode="decimal" className="px-3 py-2 text-xs rounded-lg border border-slate-300" />
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <button type="button" disabled={locating}
                            onClick={() => fillFromCurrentLocation(setLatText, setLngText, setFormMsg, setLocating, t)}
                            className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 bg-white text-slate-700 disabled:opacity-60">
                            {t('Dùng vị trí hiện tại của tôi')}
                        </button>
                        <button type="button" onClick={handleRegister} disabled={saving}
                            className="px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-600 text-white disabled:opacity-60">
                            {saving ? t('Đang lưu...') : t('Đăng ký router')}
                        </button>
                        {formMsg && <span className="text-xs text-slate-600" role="status">{formMsg}</span>}
                    </div>
                </div>
            )}

            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <div className="p-2 rounded-lg bg-slate-50">
                    <dt className="text-slate-500">{t('Router (BSSID)')}</dt>
                    <dd className="font-mono font-semibold text-slate-800 break-all">{device.lastBssid || '—'}</dd>
                </div>
                <div className="p-2 rounded-lg bg-slate-50">
                    <dt className="text-slate-500">{t('Tên Wi-Fi (SSID)')}</dt>
                    <dd className="font-semibold text-slate-800">{device.lastSsid || '—'}</dd>
                </div>
                <div className="p-2 rounded-lg bg-slate-50">
                    <dt className="text-slate-500">{t('Cập nhật vị trí lần cuối')}</dt>
                    <dd className="font-semibold text-slate-800">{formatApiDateTime(device.locationUpdatedAt, locale)}</dd>
                </div>
            </dl>
        </div>
    );
}
