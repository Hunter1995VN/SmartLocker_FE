import { useState, useEffect, useCallback, useRef } from 'react';
import { classifyGeoError, watchGeoAvailability, GEO_OS_BLOCKED_HINT } from '../utils/geolocation';
import {
    MapPin, Search, Navigation,
    X, RefreshCw, ArrowRight,
    AlertCircle, LocateFixed, SlidersHorizontal, ExternalLink,
    List, Map as MapIcon, PanelRightClose, PanelRightOpen,
} from 'lucide-react';
import { calcDistance, getStations } from '../api/stationService';
import type { Station } from '../api/stationService';
import { buildGoogleMapsDirectionsUrl, estimateTravelTime } from '../utils/kioskNavigation';
import CustomerHeader from '../components/layout/CustomerHeader';
import InteractiveStationMap from '../components/map/InteractiveStationMap';
import { useT } from '../i18n';

// ─── Config ──────────────────────────────────────────────────────────────────
const MAP_CENTER_DANANG = { lat: 16.0544, lng: 108.2022 };
const MAP_CENTER_HCMC = { lat: 10.7755, lng: 106.7005 };

type CityFilter = 'ALL' | 'DANANG' | 'HCMC';
type SizeFilter = 'ALL' | 'S' | 'M' | 'L';

interface Props {
    onLogout: () => void;
    initialStationId?: string;
    onNavigate?: (page: string, data?: any) => void;
    onNavigateDashboard?: () => void;
    onNavigateHistory?: () => void;
    onNavigateStationDetail?: (stationId: string, station?: Station) => void;
    onNavigateBooking?: (stationId: string, initialData?: { size?: 'S' | 'M' | 'L'; duration?: number; station?: Station }) => void;
}

/** Loại bỏ các bản ghi trạm trùng tên + địa chỉ */
function deduplicateStations(raw: Station[]): Station[] {
    const map = new Map<string, Station>();
    for (const s of raw) {
        const key = `${s.name.trim().toLowerCase()}|${s.address.trim().toLowerCase()}`;
        const existing = map.get(key);
        if (!existing) {
            map.set(key, s);
        } else {
            const availNew = (s.availableS ?? 0) + (s.availableM ?? 0) + (s.availableL ?? 0);
            const availOld = (existing.availableS ?? 0) + (existing.availableM ?? 0) + (existing.availableL ?? 0);
            if (availNew > availOld) map.set(key, s);
        }
    }
    return Array.from(map.values());
}

function isDaNangStation(s: Station): boolean {
    const lat = Number(s.latitude);
    return lat >= 15.5 && lat <= 16.5;
}

export default function FindStationPage({
    onLogout,
    initialStationId,
    onNavigate,
    onNavigateDashboard,
    onNavigateHistory,
    onNavigateStationDetail,
    onNavigateBooking,
}: Props) {
    const t = useT();
    const [stations, setStations] = useState<Station[]>([]);
    const [selectedStation, setSelectedStation] = useState<Station | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [cityFilter, setCityFilter] = useState<CityFilter>('ALL');
    const [sizeFilter, setSizeFilter] = useState<SizeFilter>('ALL');
    const [radiusKm, setRadiusKm] = useState<number | null>(null);
    const [showExtraFilters, setShowExtraFilters] = useState(false);
    const [mobileTab, setMobileTab] = useState<'list' | 'map'>('list');
    const [showDesktopMap, setShowDesktopMap] = useState(true);

    // Vị trí thật của người dùng: null cho tới khi trình duyệt trả về (hoặc người dùng tự ghim).
    // Không dùng tọa độ mặc định làm "vị trí của bạn" vì sẽ hiển thị sai chỗ.
    const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [locationStatus, setLocationStatus] = useState<'locating' | 'granted' | 'manual' | 'denied' | 'os-blocked' | 'unavailable' | 'timeout' | 'unsupported'>('locating');
    const [locationAccuracyM, setLocationAccuracyM] = useState<number | null>(null);
    const [mapCenter, setMapCenter] = useState(MAP_CENTER_DANANG);
    const [mapZoom, setMapZoom] = useState(13);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [apiError, setApiError] = useState<string | null>(null);

    const applyDistanceAndSort = useCallback((list: Station[], loc: { lat: number; lng: number } | null) => {
        const unique = deduplicateStations(list);
        if (!loc) return unique.map(s => ({ ...s, distanceKm: undefined })).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
        return unique
            .map(s => ({
                ...s,
                distanceKm: calcDistance(loc.lat, loc.lng, Number(s.latitude), Number(s.longitude)),
            }))
            .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    }, []);

    const fetchStationsData = useCallback(async (query?: string) => {
        setIsLoading(true);
        setApiError(null);
        try {
            const rawData = await getStations({
                search: query || undefined,
                userLat: userLocation?.lat,
                userLng: userLocation?.lng,
            });
            const sorted = applyDistanceAndSort(rawData, userLocation);
            setStations(sorted);
            if (!userLocation && !initialStationId && sorted.length > 0) {
                // Chưa có vị trí: đưa bản đồ về vùng có trạm thay vì một thành phố cố định.
                const lat = sorted.reduce((sum, s) => sum + Number(s.latitude), 0) / sorted.length;
                const lng = sorted.reduce((sum, s) => sum + Number(s.longitude), 0) / sorted.length;
                setMapCenter({ lat, lng });
            }
            if (initialStationId) {
                const target = sorted.find(s => s.id === initialStationId || s.name.trim().toLowerCase() === initialStationId.trim().toLowerCase());
                if (target) {
                    setSelectedStation(target);
                    setMapCenter({ lat: Number(target.latitude), lng: Number(target.longitude) });
                    setMapZoom(16);
                }
            }
        } catch (err) {
            console.error('Lỗi tải danh sách trạm:', err);
            setStations([]);
            setApiError(t('Không thể kết nối máy chủ Backend.'));
        } finally {
            setIsLoading(false);
        }
    }, [userLocation, applyDistanceAndSort, initialStationId]);

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchStationsData(searchQuery);
        }, 250);
        return () => clearTimeout(timer);
    }, [searchQuery, fetchStationsData]);

    const fetchUserLocation = useCallback(() => {
        if (!navigator.geolocation) {
            setLocationStatus('unsupported');
            return;
        }
        setLocationStatus('locating');
        const onSuccess = (pos: GeolocationPosition) => {
            const rawLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            setUserLocation(rawLoc);
            setLocationAccuracyM(Math.round(pos.coords.accuracy));
            setLocationStatus('granted');
            if (!initialStationId) {
                setMapCenter(rawLoc);
                setMapZoom(14);
            }
        };
        const onFail = (err: GeolocationPositionError) => {
            void classifyGeoError(err).then(setLocationStatus);
        };
        // Máy tính thường không có GPS: thử độ chính xác cao trước, hết thời gian thì dùng vị trí theo mạng/Wi-Fi.
        navigator.geolocation.getCurrentPosition(
            onSuccess,
            (err) => {
                if (err.code === 1) return onFail(err);
                navigator.geolocation.getCurrentPosition(onSuccess, onFail, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
            },
            { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
        );
    }, [initialStationId]);

    useEffect(() => {
        fetchUserLocation();
    }, [fetchUserLocation]);

    // Retry automatically once the site permission is granted or the user comes back after enabling OS location.
    // A manually pinned location is never overwritten.
    const locationStatusRef = useRef(locationStatus);
    useEffect(() => { locationStatusRef.current = locationStatus; }, [locationStatus]);
    useEffect(() => watchGeoAvailability(() => {
        if (['denied', 'os-blocked', 'unavailable', 'timeout'].includes(locationStatusRef.current)) fetchUserLocation();
    }), [fetchUserLocation]);

    const handleManualLocationChange = (newLoc: { lat: number; lng: number }) => {
        setUserLocation(newLoc);
        setLocationStatus('manual');
        setLocationAccuracyM(null);
        setMapCenter(newLoc);
        setStations(prev => {
            const updated = applyDistanceAndSort(prev, newLoc);
            if (selectedStation) {
                const found = updated.find(s => s.id === selectedStation.id);
                if (found) setSelectedStation(found);
            }
            return updated;
        });
    };

    const handleSelectCity = (city: CityFilter) => {
        setCityFilter(city);
        setSelectedStation(null);
        if (city === 'DANANG') {
            setMapCenter(MAP_CENTER_DANANG);
            setMapZoom(13);
        } else if (city === 'HCMC') {
            setMapCenter(MAP_CENTER_HCMC);
            setMapZoom(13);
        }
    };

    const filtered = stations
        .filter(s => {
            if (s.status !== 'ACTIVE') return false;
            if (cityFilter === 'DANANG' && !isDaNangStation(s)) return false;
            if (cityFilter === 'HCMC' && isDaNangStation(s)) return false;
            if (searchQuery) {
                const q = searchQuery.toLowerCase();
                if (!s.name.toLowerCase().includes(q) && !s.address.toLowerCase().includes(q)) return false;
            }
            if (sizeFilter === 'S' && (s.availableS ?? 0) <= 0) return false;
            if (sizeFilter === 'M' && (s.availableM ?? 0) <= 0) return false;
            if (sizeFilter === 'L' && (s.availableL ?? 0) <= 0) return false;
            if (radiusKm != null && s.distanceKm != null && s.distanceKm > radiusKm) return false;
            return true;
        })
        .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));

    const flyToStation = (station: Station) => {
        setSelectedStation(station);
        setMapCenter({ lat: Number(station.latitude), lng: Number(station.longitude) });
        setMapZoom(15);
    };

    const handleViewDetail = (station: Station) => {
        if (onNavigateStationDetail) {
            onNavigateStationDetail(station.id, station);
        } else if (onNavigateBooking) {
            onNavigateBooking(station.id, { station });
        }
    };

    const handleBookStation = (station: Station) => {
        if (onNavigateBooking) {
            const initialSize = sizeFilter !== 'ALL' ? sizeFilter : undefined;
            onNavigateBooking(station.id, { station, ...(initialSize ? { size: initialSize } : {}) });
        }
    };

    const handleLogout = () => {
        localStorage.clear();
        onLogout();
    };

    return (
        <div className="h-screen w-screen flex flex-col overflow-hidden bg-white" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            <h1 className="sr-only">{t('Tìm trạm gửi hành lý')}</h1>
            <CustomerHeader
                currentPage="find-station"
                onNavigate={(page, data) => {
                    if (onNavigate) onNavigate(page, data);
                    else if (page === 'dashboard') onNavigateDashboard?.();
                    else if (page === 'my-bookings') onNavigateHistory?.();
                }}
                onLogout={handleLogout}
            />

            <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
                {/* ══ MOBILE LIST / MAP SWITCHER ══ */}
                <div className="lg:hidden px-4 pt-3 pb-2 bg-white border-b border-slate-100 flex items-center gap-2 shrink-0">
                    <div className="flex flex-1 bg-slate-100 p-1 rounded-xl">
                        <button
                            type="button"
                            onClick={() => setMobileTab('list')}
                            className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                mobileTab === 'list'
                                    ? 'bg-white text-blue-600 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <List className="w-3.5 h-3.5" />
                            <span>{t('Danh sách')} ({filtered.length})</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setMobileTab('map')}
                            className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                mobileTab === 'map'
                                    ? 'bg-white text-blue-600 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <MapIcon className="w-3.5 h-3.5" />
                            <span>{t('Bản đồ')}</span>
                        </button>
                    </div>
                </div>

                {/* ══ LEFT SIDEBAR / FULL GRID WHEN MAP HIDDEN ══ */}
                <aside className={`${
                    mobileTab === 'list' ? 'flex' : 'hidden'
                } lg:flex flex-col overflow-hidden bg-white ${
                    showDesktopMap
                        ? 'w-full lg:w-[420px] shrink-0 lg:border-r border-slate-100 flex-1 lg:flex-initial lg:h-full'
                        : 'w-full flex-1 h-full'
                }`}>

                    {/* Top Search & Compact Filter Bar */}
                    <div className="p-3.5 sm:p-4 border-b border-slate-100 space-y-2.5 bg-white">
                        {/* Search Input + Locate + Filter Toggle + Desktop Map Toggle */}
                        <div className="flex items-center gap-2">
                            <div className="relative flex-1">
                                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                                <input
                                    id="find-station-search"
                                    value={searchQuery}
                                    onChange={e => setSearchQuery(e.target.value)}
                                    className="w-full h-10 pl-10 pr-8 rounded-xl bg-slate-50 border border-slate-200/80 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                                    placeholder={t('Tìm tên trạm, đường, quận...')}
                                    aria-label={t('Tìm trạm theo tên, đường hoặc quận')}
                                />
                                {searchQuery && (
                                    <button
                                        onClick={() => setSearchQuery('')}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-600 cursor-pointer"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                            <button
                                id="find-station-near-me"
                                onClick={() => fetchUserLocation()}
                                className="h-10 w-10 shrink-0 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-100 flex items-center justify-center transition-colors cursor-pointer"
                                title={t('Định vị GPS của tôi')}
                            >
                                <Navigation className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowExtraFilters(v => !v)}
                                className={`h-10 w-10 shrink-0 rounded-xl flex items-center justify-center transition-colors cursor-pointer border ${
                                    showExtraFilters || sizeFilter !== 'ALL' || radiusKm !== null
                                        ? 'bg-blue-600 text-white border-blue-600'
                                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                }`}
                                title={t('Bộ lọc cỡ tủ & bán kính')}
                            >
                                <SlidersHorizontal className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowDesktopMap(v => !v)}
                                className="hidden lg:inline-flex h-10 px-3 shrink-0 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold items-center gap-1.5 transition-colors cursor-pointer"
                                title={showDesktopMap ? t('Ẩn bản đồ') : t('Hiện bản đồ')}
                            >
                                {showDesktopMap ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
                                <span>{showDesktopMap ? t('Ẩn bản đồ') : t('Hiện bản đồ')}</span>
                            </button>
                        </div>

                        {/* Trạng thái vị trí: nói rõ khi chưa có vị trí thật thay vì hiển thị một điểm giả */}
                        <p
                            role="status"
                            className={`text-xs leading-snug rounded-lg px-2.5 py-1.5 border ${
                                locationStatus === 'granted' || locationStatus === 'manual'
                                    ? (locationAccuracyM != null && locationAccuracyM > 3000
                                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                                        : 'bg-emerald-50 text-emerald-800 border-emerald-200')
                                    : locationStatus === 'locating'
                                        ? 'bg-slate-50 text-slate-600 border-slate-200'
                                        : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                        >
                            {locationStatus === 'locating' && t('Đang xác định vị trí của bạn...')}
                            {locationStatus === 'granted' && (locationAccuracyM != null && locationAccuracyM > 3000
                                ? t('Vị trí chỉ chính xác khoảng {km} km (định vị theo mạng). Kéo ghim đỏ trên bản đồ để chỉnh lại.', { km: (locationAccuracyM / 1000).toFixed(1) })
                                : t('Đã xác định vị trí của bạn') + (locationAccuracyM != null ? ` (±${locationAccuracyM} m)` : '') + '.')}
                            {locationStatus === 'manual' && t('Đang dùng vị trí bạn tự ghim trên bản đồ.')}
                            {locationStatus === 'denied' && t('Trình duyệt đang chặn quyền vị trí. Hãy cho phép vị trí cho trang này rồi bấm nút định vị, hoặc bấm vào bản đồ để tự ghim.')}
                            {locationStatus === 'os-blocked' && `${GEO_OS_BLOCKED_HINT} ${t('Hoặc bấm vào bản đồ để tự ghim.')}`}
                            {locationStatus === 'unavailable' && t('Thiết bị chưa xác định được vị trí. Bấm nút định vị để thử lại hoặc tự ghim trên bản đồ.')}
                            {locationStatus === 'timeout' && t('Định vị quá thời gian. Bấm nút định vị để thử lại hoặc tự ghim trên bản đồ.')}
                            {locationStatus === 'unsupported' && t('Trình duyệt không hỗ trợ định vị. Hãy tự ghim vị trí trên bản đồ.')}
                        </p>

                        {/* Clean City Tabs */}
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl flex-1">
                                {[
                                    { key: 'ALL' as CityFilter, label: t('Tất cả') },
                                    { key: 'DANANG' as CityFilter, label: t('Đà Nẵng') },
                                    { key: 'HCMC' as CityFilter, label: 'TP.HCM' },
                                ].map(tab => (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        onClick={() => handleSelectCity(tab.key)}
                                        className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                            cityFilter === tab.key
                                                ? 'bg-white text-slate-900 shadow-xs'
                                                : 'text-slate-500 hover:text-slate-800'
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>
                            <span className="text-xs font-medium text-slate-500 shrink-0 px-1">
                                {filtered.length} {t('trạm')}
                            </span>
                        </div>

                        {/* Collapsible Extra Filters (Only shown when clicked) */}
                        {showExtraFilters && (
                            <div className="pt-2.5 border-t border-slate-100 flex flex-col gap-2.5 animate-fade-in-down">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-semibold text-slate-500 w-16 shrink-0">{t('Cỡ tủ:')}</span>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        {(['ALL', 'S', 'M', 'L'] as SizeFilter[]).map(sz => (
                                            <button
                                                key={sz}
                                                onClick={() => setSizeFilter(sz)}
                                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                                    sizeFilter === sz
                                                        ? 'bg-blue-600 text-white shadow-2xs'
                                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                                }`}
                                            >
                                                {sz === 'ALL' ? t('Tất cả') : `Size ${sz}`}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-semibold text-slate-500 w-16 shrink-0">{t('Bán kính:')}</span>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        {[
                                            { val: null, label: t('Mọi nơi') },
                                            { val: 5, label: '< 5km' },
                                            { val: 15, label: '< 15km' },
                                        ].map(({ val, label }) => (
                                            <button
                                                key={label}
                                                onClick={() => setRadiusKm(val)}
                                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                                    radiusKm === val
                                                        ? 'bg-blue-600 text-white shadow-2xs'
                                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                                }`}
                                            >
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Station List */}
                    <div className={`flex-1 overflow-y-auto ${
                        !showDesktopMap
                            ? 'p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 content-start bg-slate-50/50'
                            : 'divide-y divide-slate-100'
                    }`}>
                        {isLoading && stations.length === 0 ? (
                            <div className="col-span-full flex flex-col items-center justify-center py-16 text-center px-6">
                                <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
                                <p className="text-sm font-medium text-slate-500">{t('Đang tải danh sách trạm...')}</p>
                            </div>
                        ) : apiError ? (
                            <div className="col-span-full flex flex-col items-center justify-center py-14 text-center px-6">
                                <AlertCircle className="w-8 h-8 text-red-500 mb-2" />
                                <p className="text-sm font-semibold text-slate-800">{apiError}</p>
                                <button
                                    onClick={() => fetchStationsData(searchQuery)}
                                    className="mt-3 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 cursor-pointer flex items-center gap-1.5"
                                >
                                    <RefreshCw className="w-3.5 h-3.5" /> {t('Thử lại')}
                                </button>
                            </div>
                        ) : filtered.length === 0 ? (
                            <div className="col-span-full flex flex-col items-center justify-center py-16 text-center px-6">
                                <MapPin className="w-8 h-8 text-slate-300 mb-2" />
                                <p className="text-sm font-semibold text-slate-700">{t('Không tìm thấy trạm phù hợp')}</p>
                                <button
                                    onClick={() => {
                                        setSearchQuery('');
                                        setCityFilter('ALL');
                                        setSizeFilter('ALL');
                                        setRadiusKm(null);
                                    }}
                                    className="mt-2 text-xs text-blue-600 font-semibold hover:underline cursor-pointer"
                                >
                                    {t('Xóa bộ lọc')}
                                </button>
                            </div>
                        ) : (
                            filtered.map((station) => (
                                <StationCard
                                    key={station.id}
                                    station={station}
                                    userLocation={userLocation}
                                    isSelected={selectedStation?.id === station.id}
                                    gridMode={!showDesktopMap}
                                    onClick={() => flyToStation(station)}
                                    onViewDetail={() => handleViewDetail(station)}
                                    onBook={() => handleBookStation(station)}
                                />
                            ))
                        )}
                    </div>
                </aside>

                {/* ══ MAP PANEL ══ */}
                <main className={`${
                    mobileTab === 'map' ? 'flex' : 'hidden'
                } ${
                    showDesktopMap ? 'lg:flex' : 'lg:hidden'
                } flex-1 relative flex-col overflow-hidden`}>
                    {/* Mobile quick close / back to list button */}
                    <button
                        type="button"
                        onClick={() => setMobileTab('list')}
                        className="lg:hidden absolute top-3 left-3 z-[400] bg-white/95 backdrop-blur shadow-md rounded-xl px-3 py-2 text-xs font-bold text-slate-800 border border-slate-200 flex items-center gap-1.5 cursor-pointer"
                    >
                        <List className="w-3.5 h-3.5 text-blue-600" />
                        <span>{t('Danh sách')} ({filtered.length})</span>
                    </button>
                    <button
                        id="find-station-gps-btn"
                        onClick={() => {
                            if (!userLocation) {
                                fetchUserLocation();
                                return;
                            }
                            setMapCenter({ ...userLocation });
                            setMapZoom(14);
                        }}
                        className="absolute bottom-24 right-3 z-[400] bg-white shadow-md rounded-full p-3 hover:bg-slate-50 transition-colors border border-slate-200 cursor-pointer"
                        title={t('Về vị trí của bạn')}
                    >
                        <LocateFixed className="w-5 h-5 text-red-600" />
                    </button>

                    <InteractiveStationMap
                        stations={filtered}
                        selectedStation={selectedStation}
                        userLocation={userLocation}
                        center={mapCenter}
                        zoom={mapZoom}
                        radiusKm={radiusKm}
                        onSelectStation={(st) => {
                            if (st) flyToStation(st);
                            else setSelectedStation(null);
                        }}
                        onViewDetail={handleViewDetail}
                        onBookStation={handleBookStation}
                        onChangeUserLocation={(loc) => handleManualLocationChange(loc)}
                    />
                </main>
            </div>
        </div>
    );
}

// ─── Minimalist StationCard ───────────────────────────────────────────────────
function StationCard({
    station,
    userLocation,
    isSelected,
    gridMode = false,
    onClick,
    onViewDetail,
    onBook,
}: {
    station: Station;
    userLocation: { lat: number; lng: number } | null;
    isSelected: boolean;
    gridMode?: boolean;
    onClick: () => void;
    onViewDetail: () => void;
    onBook: () => void;
}) {
    const t = useT();
    const availS = Math.min(station.totalS ?? 0, station.availableS ?? 0);
    const availM = Math.min(station.totalM ?? 0, station.availableM ?? 0);
    const availL = Math.min(station.totalL ?? 0, station.availableL ?? 0);
    const totalAvail = availS + availM + availL;

    const travel = station.distanceKm != null ? estimateTravelTime(station.distanceKm) : null;
    const distLabel = station.distanceKm != null
        ? station.distanceKm < 1
            ? `${Math.round(station.distanceKm * 1000)} m`
            : `${station.distanceKm.toFixed(1)} km`
        : null;
    const etaMinutes = travel
        ? (travel.recommendedMode === 'walking' ? travel.walkingMinutes : travel.drivingMinutes)
        : null;
    const mapsUrl = buildGoogleMapsDirectionsUrl({
        userLat: userLocation?.lat,
        userLng: userLocation?.lng,
        stationLat: Number(station.latitude),
        stationLng: Number(station.longitude),
        stationName: station.name,
        stationAddress: station.address,
        travelMode: travel?.recommendedMode ?? 'driving',
    });

    const minPrice = Math.min(
        ...[station.priceS, station.priceM, station.priceL].filter((p): p is number => p != null && p > 0)
    );

    return (
        <div
            onClick={onClick}
            className={`transition-all cursor-pointer flex flex-col justify-between ${
                gridMode
                    ? `rounded-2xl bg-white p-4 border shadow-xs ${isSelected ? 'border-blue-600 ring-2 ring-blue-100' : 'border-slate-200 hover:border-blue-300'}`
                    : `px-4 py-3.5 ${isSelected ? 'bg-blue-50/70 border-l-[3px] border-l-blue-600' : 'hover:bg-slate-50/80 border-l-[3px] border-l-transparent'}`
            }`}
        >
            {/* Row 1: Title + Distance & ETA */}
            <div className="flex items-start justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 leading-snug line-clamp-1">
                    {station.name}
                </h2>
                {distLabel && (
                    <span className="shrink-0 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-md">
                        {distLabel}{etaMinutes ? ` · ~${etaMinutes}p` : ''}
                    </span>
                )}
            </div>

            {/* Row 2: Clean 1-line address */}
            <p className="text-sm text-slate-500 mt-0.5 line-clamp-1">
                {station.address}
            </p>

            {/* Row 3: Minimalist Badges (Total Available + S/M/L + Price) */}
            <div className="flex items-center justify-between mt-2.5 gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        totalAvail > 0 ? 'text-emerald-600' : 'text-amber-600'
                    }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${totalAvail > 0 ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                        {totalAvail > 0 ? t('Còn {n} ô', { n: totalAvail }) : t('Hết ô')}
                    </span>
                    <span className="text-slate-300">·</span>
                    <div className="flex items-center gap-1 text-xs font-medium text-slate-600">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100">S: <b>{availS}</b></span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100">M: <b>{availM}</b></span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100">L: <b>{availL}</b></span>
                    </div>
                </div>

                {Number.isFinite(minPrice) && (
                    <span className="text-xs font-bold text-blue-600 shrink-0">
                        {t('Từ')} {(minPrice / 1000).toFixed(0)}k/h
                    </span>
                )}
            </div>

            {/* Row 4: Action buttons */}
            <div className="flex items-center gap-1.5 mt-3">
                <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={e => e.stopPropagation()}
                    className="py-1.5 px-2.5 rounded-lg text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors flex items-center justify-center gap-1 shrink-0"
                    title={t('Mở Google Maps chỉ đường đến Kiosk')}
                >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>{t('Chỉ đường')}</span>
                    <ExternalLink className="w-3 h-3 opacity-70" />
                </a>
                <button
                    type="button"
                    onClick={e => {
                        e.stopPropagation();
                        onViewDetail();
                    }}
                    className="flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 transition-colors cursor-pointer"
                >
                    {t('Chi tiết')}
                </button>
                {totalAvail > 0 && (
                    <button
                        type="button"
                        onClick={e => {
                            e.stopPropagation();
                            onBook();
                        }}
                        className="flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors flex items-center justify-center gap-1 cursor-pointer shadow-2xs"
                    >
                        {t('Đặt tủ')} <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                )}
            </div>
        </div>
    );
}
