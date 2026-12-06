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

const controlFocus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';
const filterOptionClass = (selected: boolean) =>
    `min-h-11 rounded-lg border px-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:text-slate-500 ${controlFocus} ${
        selected
            ? 'border-blue-700 bg-blue-700 text-white'
            : 'border-slate-300 bg-white text-slate-700 hover:border-slate-500 disabled:border-slate-200 disabled:bg-slate-100'
    }`;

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
            if (s.status !== 'ACTIVE' && s.status !== 'MAINTENANCE') return false;
            if (sizeFilter !== 'ALL' && s.status !== 'ACTIVE') return false;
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
    const visibleSelectedStation = filtered.find(s => s.id === selectedStation?.id) ?? null;
    const activeFilterCount = Number(sizeFilter !== 'ALL') + Number(radiusKm != null);

    const resetFilters = () => {
        setSearchQuery('');
        handleSelectCity('ALL');
        setSizeFilter('ALL');
        setRadiusKm(null);
    };

    const flyToStation = (station: Station) => {
        setSelectedStation(station);
        setMapCenter({ lat: Number(station.latitude), lng: Number(station.longitude) });
        setMapZoom(15);
    };

    const showStationOnMap = (station: Station) => {
        flyToStation(station);
        setMobileTab('map');
        setShowDesktopMap(true);
    };

    const handleViewDetail = (station: Station) => {
        if (onNavigateStationDetail) {
            onNavigateStationDetail(station.id, station);
        } else if (station.status === 'ACTIVE' && onNavigateBooking) {
            onNavigateBooking(station.id, { station });
        }
    };

    const handleBookStation = (station: Station) => {
        if (station.status === 'ACTIVE' && onNavigateBooking) {
            const initialSize = sizeFilter !== 'ALL' ? sizeFilter : undefined;
            onNavigateBooking(station.id, { station, ...(initialSize ? { size: initialSize } : {}) });
        }
    };

    const handleLogout = () => {
        localStorage.clear();
        onLogout();
    };

    return (
        <div className="flex h-dvh w-full flex-col overflow-hidden bg-white" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            <CustomerHeader
                currentPage="find-station"
                onNavigate={(page, data) => {
                    if (onNavigate) onNavigate(page, data);
                    else if (page === 'dashboard') onNavigateDashboard?.();
                    else if (page === 'my-bookings') onNavigateHistory?.();
                }}
                onLogout={handleLogout}
            />

            <div className={`grid min-h-0 flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] overflow-hidden bg-slate-50 ${showDesktopMap ? 'lg:grid-cols-[minmax(24rem,29vw)_minmax(0,1fr)] xl:grid-cols-[minmax(26rem,30vw)_minmax(0,1fr)]' : ''}`}>
                <section aria-labelledby="find-station-heading" className="col-start-1 row-start-1 z-10 max-h-[54dvh] min-w-0 overflow-y-auto border-b border-slate-200 bg-white px-4 py-3 sm:px-5">
                    <div className={showDesktopMap ? '' : 'mx-auto max-w-5xl'}>
                        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                            <h1 id="find-station-heading" className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                                {t('Tìm trạm gửi hành lý')}
                            </h1>
                            <button
                                type="button"
                                aria-controls="find-station-map"
                                aria-expanded={showDesktopMap}
                                onClick={() => setShowDesktopMap(v => !v)}
                                className={`hidden min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-blue-800 hover:bg-blue-50 lg:inline-flex ${controlFocus}`}
                            >
                                {showDesktopMap ? <PanelRightClose size={17} aria-hidden="true" /> : <PanelRightOpen size={17} aria-hidden="true" />}
                                {showDesktopMap ? t('Ẩn bản đồ') : t('Hiện bản đồ')}
                            </button>
                        </div>

                        <div className="relative mt-2">
                            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-500" aria-hidden="true" />
                            <input
                                id="find-station-search"
                                type="search"
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-11 pr-12 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-700 focus:outline-2 focus:outline-blue-700 [&::-webkit-search-cancel-button]:hidden"
                                placeholder={t('Tìm tên trạm hoặc địa chỉ')}
                                aria-label={t('Tìm trạm theo tên, đường hoặc quận')}
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    aria-label={t('Xóa tìm kiếm')}
                                    className={`absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-xl text-slate-600 hover:bg-slate-100 ${controlFocus}`}
                                >
                                    <X size={18} aria-hidden="true" />
                                </button>
                            )}
                        </div>

                        <div className="mt-2 grid grid-cols-2 gap-2">
                            <button
                                id="find-station-near-me"
                                type="button"
                                onClick={() => fetchUserLocation()}
                                className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-2 text-sm font-semibold text-blue-900 hover:bg-blue-100 ${controlFocus}`}
                            >
                                <LocateFixed size={17} aria-hidden="true" />
                                {t('Vị trí của tôi')}
                            </button>
                            <button
                                type="button"
                                aria-expanded={showExtraFilters}
                                aria-controls="find-station-filters"
                                onClick={() => setShowExtraFilters(v => !v)}
                                className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-2 text-sm font-semibold ${controlFocus} ${
                                    showExtraFilters || activeFilterCount
                                        ? 'border-blue-700 bg-blue-700 text-white'
                                        : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                                }`}
                            >
                                <SlidersHorizontal size={17} aria-hidden="true" />
                                {t('Bộ lọc')}
                                {activeFilterCount > 0 && <span className="rounded bg-white/20 px-1.5 tabular-nums">{activeFilterCount}</span>}
                            </button>
                        </div>

                        <p
                            role="status"
                            className={`mt-2 text-xs leading-relaxed ${
                                locationStatus === 'locating' || locationStatus === 'manual'
                                    || (locationStatus === 'granted' && (locationAccuracyM ?? 0) <= 3000)
                                    ? 'text-slate-600'
                                    : 'text-amber-900'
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

                        <fieldset className="mt-3 min-w-0">
                            <legend className="mb-1.5 text-xs font-semibold text-slate-700">{t('Khu vực')}</legend>
                            <div className="grid grid-cols-3 gap-1.5">
                                {([
                                    { key: 'ALL', label: t('Tất cả') },
                                    { key: 'DANANG', label: t('Đà Nẵng') },
                                    { key: 'HCMC', label: 'TP.HCM' },
                                ] satisfies { key: CityFilter; label: string }[]).map(tab => (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        aria-pressed={cityFilter === tab.key}
                                        onClick={() => handleSelectCity(tab.key)}
                                        className={filterOptionClass(cityFilter === tab.key)}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>
                        </fieldset>

                        <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 lg:hidden">
                            {([
                                { value: 'list', label: t('Danh sách'), icon: List },
                                { value: 'map', label: t('Bản đồ'), icon: MapIcon },
                            ] as const).map(({ value, label, icon: Icon }) => (
                                <button
                                    key={value}
                                    type="button"
                                    aria-pressed={mobileTab === value}
                                    onClick={() => {
                                        setMobileTab(value);
                                        setShowExtraFilters(false);
                                    }}
                                    className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold ${controlFocus} ${
                                        mobileTab === value ? 'bg-white text-blue-800 ring-1 ring-slate-300' : 'text-slate-700'
                                    }`}
                                >
                                    <Icon size={17} aria-hidden="true" />
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>
                </section>

                <section
                    id="find-station-filters"
                    aria-labelledby="find-station-filter-heading"
                    className={`col-start-1 row-start-2 min-h-0 min-w-0 flex-col border-slate-200 bg-slate-50 ${showExtraFilters ? 'flex' : 'hidden'} ${showDesktopMap ? 'lg:border-r' : ''}`}
                >
                    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
                        <h2 id="find-station-filter-heading" className="text-base font-bold text-slate-900">{t('Bộ lọc')}</h2>
                        <fieldset className="min-w-0">
                            <legend className="mb-1.5 text-sm font-semibold text-slate-900">{t('Cỡ tủ còn trống')}</legend>
                            <div className="grid grid-cols-4 gap-1.5">
                                {(['ALL', 'S', 'M', 'L'] as const).map(size => (
                                    <button
                                        key={size}
                                        type="button"
                                        aria-pressed={sizeFilter === size}
                                        onClick={() => setSizeFilter(size)}
                                        className={filterOptionClass(sizeFilter === size)}
                                    >
                                        {size === 'ALL' ? t('Tất cả') : size}
                                    </button>
                                ))}
                            </div>
                        </fieldset>
                        <fieldset className="min-w-0">
                            <legend className="mb-1.5 text-sm font-semibold text-slate-900">{t('Bán kính')}</legend>
                            <div className="grid grid-cols-3 gap-1.5">
                                {[
                                    { value: null, label: t('Mọi nơi') },
                                    { value: 5, label: '≤ 5 km' },
                                    { value: 15, label: '≤ 15 km' },
                                ].map(({ value, label }) => (
                                    <button
                                        key={label}
                                        type="button"
                                        aria-pressed={radiusKm === value}
                                        disabled={value !== null && !userLocation}
                                        onClick={() => setRadiusKm(value)}
                                        className={filterOptionClass(radiusKm === value)}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                            {!userLocation && <p className="mt-1.5 text-xs text-slate-700">{t('Cần vị trí của bạn để lọc theo bán kính.')}</p>}
                        </fieldset>
                        <div className="grid grid-cols-2 gap-2 border-t border-slate-200 pt-3">
                            <button type="button" onClick={resetFilters} className={filterOptionClass(false)}>
                                {t('Xóa bộ lọc')}
                            </button>
                            <button type="button" onClick={() => setShowExtraFilters(false)} className={filterOptionClass(true)}>
                                {t('Xem {n} trạm', { n: filtered.length })}
                            </button>
                        </div>
                    </div>
                </section>

                <section aria-labelledby="find-station-results" className={`col-start-1 row-start-2 min-h-0 min-w-0 flex-col border-slate-200 ${showExtraFilters ? 'hidden' : mobileTab === 'list' ? 'flex' : 'hidden lg:flex'} ${showDesktopMap ? 'lg:border-r' : ''}`}>
                    <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-2.5 sm:px-5">
                        <h2 id="find-station-results" className="text-sm font-bold text-slate-900">{t('Danh sách trạm')}</h2>
                        <span aria-live="polite" className="text-sm font-semibold tabular-nums text-slate-700">{filtered.length} {t('trạm')}</span>
                    </div>
                    <div className={`grid min-h-0 flex-1 grid-cols-1 content-start gap-3 overflow-y-auto p-3 sm:px-4 ${showDesktopMap ? '' : 'lg:grid-cols-2 xl:grid-cols-3'}`}>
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
                                    onClick={resetFilters}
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
                                    onShowMap={() => showStationOnMap(station)}
                                    onViewDetail={() => handleViewDetail(station)}
                                    onBook={() => handleBookStation(station)}
                                />
                            ))
                        )}
                    </div>
                </section>

                <main
                    id="find-station-map"
                    aria-label={t('Bản đồ')}
                    className={`relative col-start-1 row-start-2 min-h-0 min-w-0 flex-col overflow-hidden ${mobileTab === 'map' && !showExtraFilters ? 'flex' : 'hidden'} ${showDesktopMap ? 'lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:flex' : 'lg:hidden'}`}
                >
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
                        selectedStation={visibleSelectedStation}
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
    onShowMap,
    onViewDetail,
    onBook,
}: {
    station: Station;
    userLocation: { lat: number; lng: number } | null;
    isSelected: boolean;
    onShowMap: () => void;
    onViewDetail: () => void;
    onBook: () => void;
}) {
    const t = useT();
    const isActive = station.status === 'ACTIVE';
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
        <article
            className={`flex min-w-0 flex-col rounded-xl border p-3.5 sm:p-4 ${
                isSelected ? 'border-blue-600 bg-blue-50/50' : 'border-slate-200 bg-white'
            }`}
        >
            <h3 className="text-[0.9375rem] font-bold leading-snug text-slate-900">
                <button
                    type="button"
                    onClick={onShowMap}
                    title={t('Xem trên bản đồ')}
                    className={`flex min-h-11 max-w-full items-center gap-2 rounded text-left hover:text-blue-800 hover:underline ${controlFocus}`}
                >
                    <MapPin size={16} aria-hidden="true" className="shrink-0 text-blue-800" />
                    <span className="min-w-0 break-words">{station.name}</span>
                </button>
            </h3>
            <p className="text-sm leading-relaxed text-slate-700">{station.address}</p>
            {distLabel && (
                <p className="mt-1 text-xs font-semibold tabular-nums text-slate-700">
                    {distLabel}{etaMinutes ? ` · ${t('Khoảng {n} phút', { n: etaMinutes })}` : ''}
                </p>
            )}

            {/* Row 3: Minimalist Badges (Total Available + S/M/L + Price) */}
            <div className="flex items-center justify-between mt-2.5 gap-2">
                {isActive ? (
                    <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            totalAvail > 0 ? 'text-emerald-800' : 'text-amber-900'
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
                ) : (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        {t('Bảo trì')}
                    </span>
                )}

                {isActive && Number.isFinite(minPrice) && (
                    <span className="shrink-0 text-xs font-bold text-blue-800">
                        {t('Từ')} {(minPrice / 1000).toFixed(0)}k/h
                    </span>
                )}
            </div>

            <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-sm font-semibold text-blue-800 hover:bg-blue-50 ${controlFocus}`}
                    title={t('Mở Google Maps chỉ đường đến Kiosk')}
                >
                    <Navigation className="size-4 shrink-0" aria-hidden="true" />
                    <span>{t('Chỉ đường')}</span>
                    <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
                </a>
                <button
                    type="button"
                    onClick={onViewDetail}
                    className={`min-h-11 flex-1 whitespace-nowrap rounded-lg border border-slate-300 px-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 ${controlFocus}`}
                >
                    {t('Chi tiết')}
                </button>
                {isActive && totalAvail > 0 && (
                    <button
                        type="button"
                        onClick={onBook}
                        className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-700 px-2 text-sm font-semibold text-white hover:bg-blue-800 ${controlFocus}`}
                    >
                        {t('Đặt tủ')} <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                    </button>
                )}
            </div>
        </article>
    );
}
