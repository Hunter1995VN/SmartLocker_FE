/**
 * AD-FE-03: UC-A03 — Manage Stations
 * Tab 1: Station Info & GPS Coordinates.
 * Cho phép xem và chỉnh sửa thông tin chi tiết trạm, tọa độ GPS, bán kính Geofence, và thông số phần cứng IoT Gateway.
 */
import { useMemo, useState } from 'react';
import {
    MapPin,
    Navigation,
    Lock,
    ExternalLink,
    Cpu,
    Trash2,
    Save,
    RotateCcw,
    CheckCircle2,
    AlertCircle,
} from 'lucide-react';
import InteractiveStationMap from '../../map/InteractiveStationMap';
import { useUserLocation } from '../../../utils/useUserLocation';
import type { StationAdminDetailDto, UpdateStationRequest } from '../../../api/adminStationService';
import { useT } from '../../../i18n';

interface StationInfoTabProps {
    station: StationAdminDetailDto;
    onUpdateSuccess: (updatedStation: StationAdminDetailDto) => void;
    onDeleteRequest: () => void;
    isUpdating: boolean;
    onSave: (req: UpdateStationRequest) => Promise<boolean>;
}

export default function StationInfoTab({
    station,
    onDeleteRequest,
    isUpdating,
    onSave,
}: StationInfoTabProps) {
    const t = useT();
    // Form fields
    const [name, setName] = useState(station.name);
    const [address, setAddress] = useState(station.address);
    const [latitude, setLatitude] = useState(String(station.latitude));
    const [longitude, setLongitude] = useState(String(station.longitude));
    const [status, setStatus] = useState<StationAdminDetailDto['status']>(station.status);
    const [opensAt, setOpensAt] = useState(station.opensAt || '06:00');
    const [closesAt, setClosesAt] = useState(station.closesAt || '22:00');
    const [contactPhone, setContactPhone] = useState(station.contactPhone || '');

    const { location: userLocation, locating, message: geoMessage, locate } = useUserLocation();
    const previewCoords = useMemo(() => {
        const lat = parseFloat(latitude);
        const lng = parseFloat(longitude);
        return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
            ? { lat, lng }
            : null;
    }, [latitude, longitude]);

    // Cảnh báo mềm: tọa độ hợp lệ về mặt toán học nhưng nằm ngoài lãnh thổ Việt Nam (thường là gõ nhầm)
    const outsideVietnam =
        previewCoords !== null &&
        (previewCoords.lat < 8 || previewCoords.lat > 23.5 || previewCoords.lng < 102 || previewCoords.lng > 110);

    // Form validation errors
    const [errors, setErrors] = useState<{ [key: string]: string }>({});
    const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);



    const validate = () => {
        const errs: { [key: string]: string } = {};

        if (!name.trim()) {
            errs.name = t('Tên trạm không được để trống');
        }

        if (!address.trim()) {
            errs.address = t('Địa chỉ không được để trống');
        }

        const latNum = parseFloat(latitude);
        if (isNaN(latNum)) {
            errs.latitude = t('Vĩ độ (Latitude) phải là số');
        } else if (latNum < -90 || latNum > 90) {
            errs.latitude = t('Vĩ độ phải trong khoảng từ -90 đến 90');
        }

        const lngNum = parseFloat(longitude);
        if (isNaN(lngNum)) {
            errs.longitude = t('Kinh độ (Longitude) phải là số');
        } else if (lngNum < -180 || lngNum > 180) {
            errs.longitude = t('Kinh độ phải trong khoảng từ -180 đến 180');
        }

        setErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFeedbackMsg(null);

        if (!validate()) return;

        const success = await onSave({
            name: name.trim(),
            address: address.trim(),
            latitude: parseFloat(latitude),
            longitude: parseFloat(longitude),
            status,
            opensAt,
            closesAt,
            contactPhone: contactPhone.trim() || undefined,
        });

        if (success) {
            setFeedbackMsg({ type: 'success', text: t('Cập nhật trạm và đẩy cấu hình thành công!') });
        } else {
            setFeedbackMsg({ type: 'error', text: t('Có lỗi xảy ra khi cập nhật trạm. Vui lòng thử lại.') });
        }
    };

    const handleReset = () => {
        setName(station.name);
        setAddress(station.address);
        setLatitude(String(station.latitude));
        setLongitude(String(station.longitude));
        setStatus(station.status);
        setOpensAt(station.opensAt || '06:00');
        setClosesAt(station.closesAt || '22:00');
        setContactPhone(station.contactPhone || '');
        setErrors({});
        setFeedbackMsg(null);
    };

    const openGoogleMaps = () => {
        const url = `https://www.google.com/maps?q=${latitude},${longitude}`;
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    return (
        <form onSubmit={handleFormSubmit} className="space-y-5">
            {feedbackMsg && (
                <div className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                    feedbackMsg.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}>
                    {feedbackMsg.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    )}
                    <span>{feedbackMsg.text}</span>
                </div>
            )}

            {/* Row 1: Station Code & Display Name */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                        <span>{t('Mã trạm (Station ID)')}</span>
                        <span className="text-xs text-slate-500 font-normal">{t('Hệ thống gán cố định')}</span>
                    </label>
                    <div className="relative">
                        <input
                            type="text"
                            readOnly
                            value={station.id.slice(0, 8).toUpperCase()}
                            className="w-full pl-3 pr-9 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-600 cursor-not-allowed select-all"
                        />
                        <Lock className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{t('Định danh duy nhất ánh xạ tới MCU vi điều khiển')}</p>
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                        {t('Tên hiển thị trạm (Station Name)')} <span className="text-rose-500">*</span>
                    </label>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => {
                            setName(e.target.value);
                            if (errors.name) setErrors(prev => ({ ...prev, name: '' }));
                        }}
                        className={`w-full px-3 py-2.5 bg-white border rounded-xl text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 transition ${
                            errors.name
                                ? 'border-rose-300 focus:ring-rose-500/20 focus:border-rose-500'
                                : 'border-slate-200 focus:ring-blue-500/20 focus:border-blue-500'
                        }`}
                        placeholder={t('Nhập tên trạm...')}
                    />
                    {errors.name ? (
                        <p className="text-xs text-rose-500 font-semibold mt-1">{errors.name}</p>
                    ) : (
                        <p className="text-xs text-slate-500 mt-1">{t('Hiển thị cho khách hàng trên web & mobile portal')}</p>
                    )}
                </div>
            </div>

            {/* Row 2: Detailed Address */}
            <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('Địa chỉ chi tiết (Address Specification)')} <span className="text-rose-500">*</span>
                </label>
                <input
                    type="text"
                    value={address}
                    onChange={(e) => {
                        setAddress(e.target.value);
                        if (errors.address) setErrors(prev => ({ ...prev, address: '' }));
                    }}
                    className={`w-full px-3 py-2.5 bg-white border rounded-xl text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 transition ${
                        errors.address
                            ? 'border-rose-300 focus:ring-rose-500/20 focus:border-rose-500'
                            : 'border-slate-200 focus:ring-blue-500/20 focus:border-blue-500'
                    }`}
                    placeholder={t('Nhập địa chỉ vị trí đặt trạm...')}
                />
                {errors.address && (
                    <p className="text-xs text-rose-500 font-semibold mt-1">{errors.address}</p>
                )}
            </div>

            {/* Row 3: GPS Latitude & Longitude & Status */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                        {t('GPS Vĩ độ (Latitude)')} <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                        <MapPin className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={latitude}
                            onChange={(e) => {
                                setLatitude(e.target.value);
                                if (errors.latitude) setErrors(prev => ({ ...prev, latitude: '' }));
                            }}
                            className={`w-full pl-9 pr-3 py-2.5 bg-white border rounded-xl text-xs font-mono text-slate-900 font-semibold focus:outline-none focus:ring-2 transition ${
                                errors.latitude
                                    ? 'border-rose-300 focus:ring-rose-500/20 focus:border-rose-500'
                                    : 'border-slate-200 focus:ring-blue-500/20 focus:border-blue-500'
                            }`}
                            placeholder={t('Ví dụ: 16.053820')}
                        />
                    </div>
                    {errors.latitude ? (
                        <p className="text-xs text-rose-500 font-semibold mt-1">{errors.latitude}</p>
                    ) : (
                        <p className="text-xs text-slate-500 mt-1">{t('Phạm vi hợp lệ: -90 đến 90')}</p>
                    )}
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                        {t('GPS Kinh độ (Longitude)')} <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                        <Navigation className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={longitude}
                            onChange={(e) => {
                                setLongitude(e.target.value);
                                if (errors.longitude) setErrors(prev => ({ ...prev, longitude: '' }));
                            }}
                            className={`w-full pl-9 pr-3 py-2.5 bg-white border rounded-xl text-xs font-mono text-slate-900 font-semibold focus:outline-none focus:ring-2 transition ${
                                errors.longitude
                                    ? 'border-rose-300 focus:ring-rose-500/20 focus:border-rose-500'
                                    : 'border-slate-200 focus:ring-blue-500/20 focus:border-blue-500'
                            }`}
                            placeholder={t('Ví dụ: 108.202214')}
                        />
                    </div>
                    {errors.longitude ? (
                        <p className="text-xs text-rose-500 font-semibold mt-1">{errors.longitude}</p>
                    ) : (
                        <p className="text-xs text-slate-500 mt-1">{t('Phạm vi hợp lệ: -180 đến 180')}</p>
                    )}
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                        {t('Trạng thái vận hành')}
                    </label>
                    <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as StationAdminDetailDto['status'])}
                        className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
                    >
                        <option value="ACTIVE">{t('ACTIVE (Hoạt động)')}</option>
                        <option value="MAINTENANCE">{t('MAINTENANCE (Bảo trì)')}</option>
                        <option value="INACTIVE">{t('INACTIVE (Ngưng hoạt động)')}</option>
                    </select>
                    <p className="text-xs text-slate-500 mt-1">{t('Trạng thái phát tín hiệu cho app')}</p>
                </div>
            </div>

            {/* Row 3.5: Giờ hoạt động & SĐT hỗ trợ tại trạm */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                        {t('Giờ mở cửa')}
                    </label>
                    <input
                        type="time"
                        value={opensAt}
                        onChange={(e) => setOpensAt(e.target.value)}
                        className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                </div>
                <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                        {t('Giờ đóng cửa')}
                    </label>
                    <input
                        type="time"
                        value={closesAt}
                        onChange={(e) => setClosesAt(e.target.value)}
                        className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                </div>
                <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                        {t('SĐT hỗ trợ')}
                    </label>
                    <input
                        type="tel"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        maxLength={20}
                        placeholder="0901234567"
                        className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                    <p className="text-xs text-slate-500 mt-1">Kiosk Hotline</p>
                </div>
            </div>

            {/* Row 4: Vị trí trên bản đồ & vùng giới hạn Preview */}
            <div className="bg-slate-50/70 rounded-2xl border border-slate-200/80 p-4">
                <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-blue-600" />
                        <span>{t('Vị trí trên bản đồ & vùng giới hạn')}</span>
                    </span>
                    <span className="text-xs font-bold text-blue-700 bg-blue-100/60 px-2 py-0.5 rounded-lg border border-blue-200">
                        {t('Bán kính BLE / Geofence: 50 mét')}
                    </span>
                </div>

                {/* Bản đồ thật: vị trí tủ theo tọa độ đang nhập + vị trí của admin/staff */}
                <div className="relative h-72 rounded-xl overflow-hidden border border-slate-200 bg-[#e5ebee]">
                    {previewCoords ? (
                        <InteractiveStationMap
                            stations={[
                                {
                                    id: station.id,
                                    name: name || station.name,
                                    address,
                                    latitude: previewCoords.lat,
                                    longitude: previewCoords.lng,
                                    status: station.status,
                                    totalS: 0,
                                    totalM: 0,
                                    totalL: 0,
                                },
                            ]}
                            selectedStation={null}
                            userLocation={userLocation}
                            center={previewCoords}
                            zoom={17}
                            fitUserAndStations
                            pinLabel={t('Vị trí tủ')}
                            onLocateMe={locate}
                            locating={locating}
                            geoMessage={geoMessage}
                            onSelectStation={() => {}}
                            onViewDetail={() => {}}
                            onBookStation={() => {}}
                        />
                    ) : (
                        <div className="h-full flex items-center justify-center text-xs font-semibold text-slate-500 px-4 text-center">
                            {t('Nhập vĩ độ / kinh độ hợp lệ để xem vị trí tủ trên bản đồ.')}
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={openGoogleMaps}
                        className="absolute top-2.5 right-2.5 z-[460] flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/95 backdrop-blur-sm border border-slate-200 text-xs font-bold text-blue-600 hover:text-blue-700 hover:bg-white shadow-sm transition cursor-pointer"
                    >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{t('Mở Google Maps')}</span>
                    </button>
                </div>
                {outsideVietnam && (
                    <p role="alert" className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-2">
                        {t('Tọa độ này nằm ngoài lãnh thổ Việt Nam. Kiểm tra lại vĩ độ/kinh độ (Đà Nẵng ≈ 16.07, 108.22).')}
                    </p>
                )}
                <p className="text-xs text-slate-500 mt-2 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    GPS: {previewCoords ? `${previewCoords.lat.toFixed(6)}, ${previewCoords.lng.toFixed(6)}` : '—'}
                    {userLocation && ` · ${t('Ghim đỏ là vị trí hiện tại của bạn')}`}
                </p>
            </div>

            {/* Row 5: IoT Gateway & Kiosk Hardware Specs */}
            <div className="bg-slate-50/80 rounded-2xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-slate-200/80 flex items-center justify-center text-slate-700">
                        <Cpu className="w-4 h-4" />
                    </div>
                    <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{t('Cổng IoT & Thông số')}</p>
                        <p className="font-semibold text-slate-800">LAN IP: 192.168.10.42</p>
                    </div>
                </div>

                <div className="text-slate-600">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">{t('Bộ điều khiển')}</span>
                    <span className="font-semibold">ARM Cortex-M4 STM32F4</span>
                </div>

                <div className="text-slate-600">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">{t('Cảm biến trọng lượng')}</span>
                    <span className="font-semibold text-emerald-600">{t('Đã hiệu chuẩn (đang hoạt động)')}</span>
                </div>
            </div>

            {/* Bottom Actions Bar */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                {/* Left: Delete Station */}
                <button
                    type="button"
                    onClick={onDeleteRequest}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition cursor-pointer"
                >
                    <Trash2 className="w-4 h-4" />
                    <span>{t('Ngưng hoạt động / Xóa trạm')}</span>
                </button>

                {/* Right: Reset & Save */}
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={handleReset}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 transition cursor-pointer"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{t('Hủy bỏ')}</span>
                    </button>

                    <button
                        type="submit"
                        disabled={isUpdating}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm shadow-blue-500/20 disabled:opacity-50 transition cursor-pointer"
                    >
                        {isUpdating ? (
                            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <Save className="w-4 h-4" />
                        )}
                        <span>{t('Lưu & Đẩy cấu hình Edge IoT')}</span>
                    </button>
                </div>
            </div>
        </form>
    );
}
