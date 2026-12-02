/**
 * Vị trí tủ theo router Wi-Fi mà ESP32 đang kết nối.
 * Backend tra BSSID trong bảng router đã đăng ký để ra tọa độ; offline thì đây là vị trí cuối cùng đã biết.
 */
import { useEffect, useState } from 'react';
import { MapPin, WifiOff, Wifi, AlertTriangle, HelpCircle } from 'lucide-react';
import adminStationService, { type IoTDeviceDto, type StationAdminDetailDto } from '../../../api/adminStationService';

interface DeviceLocationCardProps {
    device: IoTDeviceDto;
    /** Gọi sau khi đăng ký router thành công để cha tải lại vị trí. */
    onRegistered?: () => void;
}

/** Backend trả UTC không có "Z" -> thêm Z để trình duyệt không hiểu nhầm là giờ local. */
function formatApiDateTime(value?: string | null): string {
    if (!value) return '—';
    const iso = /[zZ]$|[+-]\d{2}:?\d{2}$/.test(value) ? value : `${value}Z`;
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('vi-VN');
}

const DELTA = 0.003; // ~300 m mỗi phía quanh điểm đánh dấu

export default function DeviceLocationCard({ device, onRegistered }: DeviceLocationCardProps) {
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
        if (st) { // gợi ý tên + tọa độ theo trạm, admin vẫn sửa được
            if (!name.trim()) setName(st.name);
            setLatText(String(st.latitude));
            setLngText(String(st.longitude));
        }
    };

    const handleRegister = async () => {
        const latitude = Number(latText.replace(',', '.'));
        const longitude = Number(lngText.replace(',', '.'));
        if (!device.lastBssid || !stationId || !name.trim() || !latText.trim() || !lngText.trim()
            || Number.isNaN(latitude) || Number.isNaN(longitude)) {
            setFormMsg('Chọn trạm đặt tủ, nhập tên địa điểm và tọa độ hợp lệ.');
            return;
        }
        setSaving(true);
        setFormMsg(null);
        try {
            const res = await adminStationService.registerWifiAccessPoint({
                bssid: device.lastBssid, name: name.trim(), latitude, longitude, stationId,
            });
            if (res.success) {
                setFormMsg('Đã đăng ký router. Vị trí sẽ cập nhật ở heartbeat kế tiếp (tối đa 30 giây).');
                onRegistered?.();
            } else {
                setFormMsg(res.message || 'Không đăng ký được router.');
            }
        } catch (err: unknown) {
            const e = err as { response?: { data?: { message?: string } } };
            setFormMsg(e?.response?.data?.message || 'Lỗi kết nối khi đăng ký router.');
        } finally {
            setSaving(false);
        }
    };

    const online = device.connectivityStatus === 'ONLINE';
    const lat = device.locationLatitude;
    const lng = device.locationLongitude;
    const hasLocation = typeof lat === 'number' && typeof lng === 'number';
    const hasRouter = !!device.lastBssid;

    const mapSrc = hasLocation
        ? `https://www.openstreetmap.org/export/embed.html?bbox=${lng - DELTA}%2C${lat - DELTA}%2C${lng + DELTA}%2C${lat + DELTA}&layer=mapnik&marker=${lat}%2C${lng}`
        : null;

    return (
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/60"><MapPin className="w-4 h-4" /></span>
                    <div>
                        <h3 className="text-sm font-bold text-slate-900">Vị trí tủ (theo router Wi-Fi)</h3>
                        <p className="text-xs text-slate-500">
                            {hasLocation
                                ? `${device.locationName ?? ''} · ${device.locationSource === 'AUTO'
                                    ? `tự động theo WiFi${device.locationAccuracyMeters ? ` (sai số ~${device.locationAccuracyMeters} m)` : ''}`
                                    : 'router đã đăng ký'}`
                                : hasRouter ? 'Chưa xác định được vị trí — hãy đăng ký router bên dưới' : 'Chưa nhận thông tin router từ ESP32'}
                        </p>
                    </div>
                </div>
                <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full border ${
                    online ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}>
                    {online ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                    {online ? 'Trực tuyến' : 'Mất kết nối — vị trí cuối cùng đã biết'}
                </span>
            </div>

            {device.locationChangedWhileOffline && (
                <div role="alert" className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>Tủ vừa kết nối lại qua một router khác với trước khi mất kết nối. Hãy kiểm tra xem tủ có bị dời chỗ không.</span>
                </div>
            )}

            {mapSrc ? (
                <iframe
                    title="Vị trí tủ"
                    src={mapSrc}
                    loading="lazy"
                    className={`w-full h-56 rounded-xl border border-slate-200 ${online ? '' : 'grayscale opacity-80'}`}
                />
            ) : (
                <div className="flex items-center gap-2 h-24 justify-center rounded-xl bg-slate-50 border border-dashed border-slate-300 text-slate-500 text-xs">
                    <HelpCircle className="w-4 h-4" />
                    {hasRouter ? 'Đăng ký BSSID bên dưới trong danh sách router để hiện vị trí.' : 'Cần nạp firmware mới để gửi BSSID.'}
                </div>
            )}

            {needsRegistration && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <p className="text-xs font-semibold text-slate-700">
                        {hasLocation ? 'Ghi đè vị trí tự động bằng cách đăng ký router này' : 'Đăng ký router này'} ({device.lastBssid})
                    </p>
                    <p className="text-xs text-slate-500">
                        Chọn trạm mà router này phục vụ. Tủ nối vào router sẽ thuộc trạm đó, và khách đặt được tủ ở đó
                        (tủ đang có đơn đặt chỗ thì không bị chuyển trạm).
                    </p>
                    <select value={stationId} onChange={e => handleStationChange(e.target.value)} aria-label="Trạm đặt tủ"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white">
                        <option value="">— Chọn trạm đặt tủ —</option>
                        {stations.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input value={name} onChange={e => setName(e.target.value)} placeholder="Tên địa điểm"
                            aria-label="Tên địa điểm" className="px-3 py-2 text-xs rounded-lg border border-slate-300" />
                        <input value={latText} onChange={e => setLatText(e.target.value)} placeholder="Vĩ độ, vd 16.0439"
                            aria-label="Vĩ độ" inputMode="decimal" className="px-3 py-2 text-xs rounded-lg border border-slate-300" />
                        <input value={lngText} onChange={e => setLngText(e.target.value)} placeholder="Kinh độ, vd 108.1993"
                            aria-label="Kinh độ" inputMode="decimal" className="px-3 py-2 text-xs rounded-lg border border-slate-300" />
                    </div>
                    <div className="flex items-center gap-3">
                        <button type="button" onClick={handleRegister} disabled={saving}
                            className="px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-600 text-white disabled:opacity-60">
                            {saving ? 'Đang lưu...' : 'Đăng ký router'}
                        </button>
                        {formMsg && <span className="text-xs text-slate-600" role="status">{formMsg}</span>}
                    </div>
                </div>
            )}

            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <div className="p-2 rounded-lg bg-slate-50">
                    <dt className="text-slate-500">Router (BSSID)</dt>
                    <dd className="font-mono font-semibold text-slate-800 break-all">{device.lastBssid || '—'}</dd>
                </div>
                <div className="p-2 rounded-lg bg-slate-50">
                    <dt className="text-slate-500">Tên Wi-Fi (SSID)</dt>
                    <dd className="font-semibold text-slate-800">{device.lastSsid || '—'}</dd>
                </div>
                <div className="p-2 rounded-lg bg-slate-50">
                    <dt className="text-slate-500">Cập nhật vị trí lần cuối</dt>
                    <dd className="font-semibold text-slate-800">{formatApiDateTime(device.locationUpdatedAt)}</dd>
                </div>
            </dl>
        </div>
    );
}
