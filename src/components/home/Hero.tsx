import { useEffect, useMemo, useState } from 'react';
import { useNetworkStats } from '../../utils/useNetworkStats';
import { MapPin, Clock, Package, Search, Zap, Shield, Wifi, RotateCw, ChevronDown, QrCode, MapPinned } from 'lucide-react';
import { getStations } from '../../api/stationService';
import { useLanguage, useT } from '../../i18n';

/** Sự kiện để các khối khác (bảng giá) chọn sẵn cỡ tủ trong widget này. */
export const SELECT_SIZE_EVENT = 'smartlocker:select-size';

/**
 * Hero Component - Phần Hero chính của trang với Booking Widget
 * Được thiết kế lại với spacing và visual hierarchy cân bằng hơn
 */
const DURATION_OPTIONS = [2, 4, 5, 8, 12, 24] as const;

function computeLiveTimeWindow(durationHours: number, lang: 'VI' | 'EN') {
  const start = new Date();
  const rem = start.getMinutes() % 15;
  start.setMinutes(start.getMinutes() + (rem === 0 ? 15 : 15 - rem), 0, 0);
  const end = new Date(start.getTime() + durationHours * 3600 * 1000);
  const fmt = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const isNextDay = end.getDate() !== start.getDate() || end.getMonth() !== start.getMonth();
  const prefix = lang === 'EN' ? 'Today' : 'Hôm nay';
  const nextDaySuffix = isNextDay ? ' (+1d)' : '';
  return `${prefix}, ${fmt(start)} - ${fmt(end)}${nextDaySuffix}`;
}

const Hero = () => {
    const t = useT();
    const { lang } = useLanguage();
  const { lockers, stations: totalActiveStations } = useNetworkStats();
  const [selectedSize, setSelectedSize] = useState('M');
  const [selectedStation, setSelectedStation] = useState('');
  const [durationHours, setDurationHours] = useState<number>(5);
  const [stationOptions, setStationOptions] = useState<{ id: string; name: string }[]>([]);

  // Danh sách trạm thật từ hệ thống (không còn tên trạm viết cứng).
  useEffect(() => {
    let alive = true;
    getStations()
      .then((list) => { if (alive) setStationOptions(list.filter((s) => s.status === 'ACTIVE').map((s) => ({ id: s.id, name: s.name }))); })
      .catch(() => { /* không tải được: vẫn cho phép mở bản đồ để chọn trạm */ });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const onSelectSize = (e: Event) => {
      const size = (e as CustomEvent<string>).detail;
      if (size === 'S' || size === 'M' || size === 'L') setSelectedSize(size);
    };
    window.addEventListener(SELECT_SIZE_EVENT, onSelectSize);
    return () => window.removeEventListener(SELECT_SIZE_EVENT, onSelectSize);
  }, []);

  const lockerSizes = [
    { 
      code: 'S', 
      name: 'Size S', 
      desc: t('Balo / Túi xách'),
      selected: selectedSize === 'S',
      onClick: () => setSelectedSize('S')
    },
    { 
      code: 'M', 
      name: 'Size M', 
      desc: t('Vali 20" cabin'),
      selected: selectedSize === 'M',
      onClick: () => setSelectedSize('M'),
      popular: true
    },
    { 
      code: 'L', 
      name: 'Size L', 
      desc: t('Vali lớn 28"'),
      selected: selectedSize === 'L',
      onClick: () => setSelectedSize('L')
    },
  ];

  const valueProps = [
    { icon: Zap, text: t('Nhận tủ trong 30s'), color: 'text-on-warning-container', bg: 'bg-warning-container' },
    { icon: Shield, text: t('Có bảo hiểm hành lý'), color: 'text-primary', bg: 'bg-primary-fixed' },
    { icon: Wifi, text: t('Mở tủ Offline chuẩn JWS'), color: 'text-tertiary', bg: 'bg-tertiary-fixed' },
    { icon: RotateCw, text: t('Hoàn tiền linh hoạt'), color: 'text-on-secondary-container', bg: 'bg-secondary-container' },
  ];

  const timeWindowLabel = useMemo(
    () => computeLiveTimeWindow(durationHours, lang),
    [durationHours, lang],
  );

  const showcaseStationName = useMemo(() => {
    const chosen = stationOptions.find((s) => s.id === selectedStation);
    return chosen?.name || stationOptions[0]?.name || t('Mạng lưới SmartLocker');
  }, [stationOptions, selectedStation, t]);

  const handleSearch = () => {
    // Mở bản đồ trạm với các tham số người dùng đã chọn.
    const params = new URLSearchParams();
    if (selectedStation) params.set('stationId', selectedStation);
    if (selectedSize) params.set('size', selectedSize);
    params.set('hours', String(durationHours));
    window.location.assign(`/find-station?${params.toString()}`);
  };

  return (
    <>
      {/* Hero Section - Improved */}
      <section className="relative pt-10 pb-14 md:pt-14 md:pb-20 overflow-hidden bg-surface-bright">
        {/* Layered Background Effects */}
        <div className="absolute inset-0 grid-pattern opacity-30 -z-10"></div>
        
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          {/* Top Badges & Main Copy */}
          <div className="max-w-5xl mx-auto text-center mb-9">
            {/* Headline */}
            <h1 className="max-w-5xl mx-auto text-3xl sm:text-4xl md:text-[44px] lg:text-[52px] xl:text-6xl font-bold text-on-surface tracking-tight mb-6 leading-[1.15]">
              <span className="sm:whitespace-nowrap block">{t('Gửi Hành Lý Thông Minh 24/7 —')}</span>
              <span className="sm:whitespace-nowrap block mt-1">
                <span className="text-gradient">{t('Tự Do Khám Phá')}</span> {t('Từng Góc Phố')}
              </span>
            </h1>
            
            {/* Subtitle */}
            <p className="text-base sm:text-lg text-secondary max-w-2xl mx-auto leading-relaxed mb-8">
              {t('Đặt tủ trực tuyến chỉ trong')} <strong className="text-primary font-semibold">{t('30 giây')}</strong>{t('. Quét mã QR mở tủ tại ga tàu metro, phố đi bộ và sân bay. An toàn tuyệt đối, mở khóa tức thì kể cả khi mất kết nối Internet.')}
            </p>

            {/* Value Props Pill Row */}
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 max-w-2xl mx-auto lg:max-w-none lg:flex-nowrap">
              {valueProps.map((prop, index) => (
                <span
                  key={index}
                  className="inline-flex items-center justify-center gap-2 px-3 sm:px-3.5 py-2 rounded-full bg-white border border-outline-variant/40 text-on-surface text-xs sm:text-sm font-semibold shadow-elevation-1 hover-lift whitespace-nowrap"
                >
                  <span className={`w-5 h-5 rounded-md ${prop.bg} flex items-center justify-center shrink-0`}>
                    <prop.icon className={`w-3 h-3 ${prop.color}`} />
                  </span>
                  {prop.text}
                </span>
              ))}
            </div>
          </div>

          {/* Floating Quick Booking & Search Bar Widget */}
          <div 
            className="max-w-6xl mx-auto bg-white rounded-2xl border border-outline-variant/50 shadow-elevation-3 p-5 md:p-6 relative z-20 hover-lift"
            id="booking-widget"
          >
            <div className="flex items-center gap-2 mb-4">
              <MapPinned className="w-5 h-5 text-primary" />
              <h2 className="text-base font-bold text-on-surface">{t('Tìm tủ trống gần bạn')}</h2>
              <span className="text-xs text-secondary">{t('(theo vị trí thời gian thực)')}</span>
            </div>

            <form className="grid grid-cols-1 md:grid-cols-12 gap-3.5 md:gap-4 items-end" onSubmit={(e) => { e.preventDefault(); handleSearch(); }}>
              {/* Input 1: Location Dropdown */}
              <div className="md:col-span-4 flex flex-col gap-1.5">
                <label htmlFor="hero-station" className="text-xs font-bold text-on-surface uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-primary" />
                  {t('Chọn trạm gửi')}
                </label>
                <div className="relative">
                  <select 
                    className="w-full h-12 bg-surface-container-low/40 border border-outline-variant/60 rounded-xl px-3.5 pr-10 text-on-surface text-sm font-semibold focus:ring-2 focus:ring-primary-container focus:border-primary-container outline-none transition-all cursor-pointer appearance-none hover:border-primary/40"
                    id="hero-station"
                    value={selectedStation}
                    onChange={(e) => setSelectedStation(e.target.value)}
                  >
                    <option value="">{t('📍 Chọn trạm gửi gần bạn...')}</option>
                    {stationOptions.map((station) => (
                      <option key={station.id} value={station.id}>📍 {station.name}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute inset-y-0 right-3 my-auto w-5 h-5 text-secondary pointer-events-none" />
                </div>
              </div>

              {/* Input 2: Time Range Selector (live clock + selectable duration) */}
              <div className="md:col-span-3 flex flex-col gap-1.5">
                <label htmlFor="hero-duration" className="text-xs font-bold text-on-surface uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-primary" />
                  {t('Thời gian gửi')}
                </label>
                <div className="relative h-12 bg-surface-container-low/40 border border-outline-variant/60 rounded-xl px-3.5 flex items-center justify-between text-on-surface text-sm font-semibold hover:border-primary/40 transition-all">
                  <span className="truncate pr-2 pointer-events-none">{timeWindowLabel}</span>
                  <span className="flex items-center gap-1 shrink-0 pointer-events-none">
                    <span className="px-2 py-0.5 text-xs font-bold bg-primary-container/10 text-primary rounded-md">
                      {durationHours}h
                    </span>
                    <ChevronDown className="w-4 h-4 text-secondary" />
                  </span>
                  <select
                    id="hero-duration"
                    aria-label={t('Chọn thời lượng gửi tủ')}
                    value={durationHours}
                    onChange={(e) => setDurationHours(Number(e.target.value))}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  >
                    {DURATION_OPTIONS.map((hrs) => (
                      <option key={hrs} value={hrs}>
                        {hrs} {t('giờ')} ({computeLiveTimeWindow(hrs, lang)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Input 3: Locker Size Selector Pills */}
              <div className="md:col-span-5 flex flex-col gap-1.5">
                <span className="text-xs font-bold text-on-surface uppercase tracking-wider flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-primary" />
                  {t('Kích thước ngăn tủ')}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {lockerSizes.map((size) => (
                    <label 
                      key={size.code}
                      className="cursor-pointer"
                    >
                      <input 
                        type="radio" 
                        name="locker_size" 
                        value={size.code}
                        checked={size.selected}
                        onChange={size.onClick}
                        className="peer sr-only"
                      />
                      <div 
                        className={`relative h-12 rounded-xl border-2 text-center flex flex-col justify-center items-center px-2 transition-all hover:border-primary/40 ${
                          size.selected 
                            ? 'border-primary-container bg-primary-container/5 shadow-elevation-1' 
                            : 'border-outline-variant/60 bg-surface-container-low/40'
                        }`}
                      >
                        {size.popular && !size.selected && (
                          <span className="absolute -top-2 right-2 px-1.5 py-0.5 rounded-full bg-warning-container text-on-warning-container text-[10px] font-bold uppercase">Hot</span>
                        )}
                        <span className={`font-bold text-xs sm:text-sm leading-tight ${size.selected ? 'text-primary' : 'text-on-surface'}`}>
                          {size.name} {size.popular && '★'}
                        </span>
                        <span className="text-[11px] text-secondary truncate leading-tight">{size.desc}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Submit Action Button */}
              <div className="md:col-span-12 flex flex-col sm:flex-row items-center justify-between pt-4 border-t border-outline-variant/30 gap-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-secondary">
                  <span className="relative flex items-center justify-center">
                    <span className="w-2.5 h-2.5 rounded-full bg-tertiary-container"></span>
                    <span className="absolute w-2.5 h-2.5 rounded-full bg-tertiary-container animate-ping motion-reduce:animate-none opacity-75"></span>
                  </span>
                  <span>{lockers != null ? <><strong className="text-on-surface font-bold">{lockers} {t('ô tủ')}</strong> {t('thuộc mạng lưới trạm đang hoạt động')}</> : t('Mạng lưới trạm tủ đang hoạt động')}</span>
                </div>
                <button 
                  type="submit"
                  className="w-full sm:w-auto px-7 h-12 bg-primary-container hover:bg-on-primary-fixed-variant active:bg-on-primary-fixed-variant text-on-primary rounded-xl text-sm sm:text-base font-bold flex items-center justify-center gap-2 shadow-elevation-2 hover:shadow-elevation-3 transition-all active:scale-[0.98] cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  <span>{t('Tìm tủ trống ngay')}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Trust Bar Below Widget */}
          <div className="max-w-6xl mx-auto mt-6 flex flex-wrap items-center justify-center gap-x-8 gap-y-2.5 text-sm text-secondary">
            <div className="flex items-center gap-2">
              <QrCode className="w-4 h-4 text-primary" />
              <span>{t('Mở tức thì với QR Code')}</span>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" />
              <span>{t('Bảo hiểm hành lý theo từng đơn')}</span>
            </div>
            <div className="flex items-center gap-2">
              <Wifi className="w-4 h-4 text-primary" />
              <span>{t('Hoạt động kể cả khi offline')}</span>
            </div>
            <div className="flex items-center gap-2">
              <RotateCw className="w-4 h-4 text-primary" />
              <span>{t('Hoàn tiền 100% nếu hủy')}</span>
            </div>
          </div>

          {/* Hero Visual Showcase */}
          <div className="mt-10 max-w-6xl mx-auto">
            <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-outline-variant/40 dark:border-blue-400/20 shadow-elevation-3 dark:shadow-2xl">
              <div className="relative h-[280px] sm:h-[320px] md:h-[350px]">
                {/* Hero Image Placeholder với thiết kế đẹp */}
                <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-700 dark:from-blue-600 dark:via-blue-700 dark:to-indigo-900">
                  {/* Decorative circles */}
                  <div className="absolute top-10 left-10 w-40 h-40 rounded-full bg-white/10 blur-2xl"></div>
                  <div className="absolute bottom-10 right-10 w-60 h-60 rounded-full bg-indigo-300/15 blur-3xl"></div>
                  <div className="absolute inset-0 dot-pattern opacity-20"></div>
                  
                  {/* Content overlay */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-6">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center mb-4 shadow-xl">
                      <Package className="w-8 h-8 sm:w-10 sm:h-10" />
                    </div>
                    <h3 className="text-xl md:text-2xl font-bold mb-1.5 text-center text-balance">
                      {t('Trạm tủ thông minh SmartLocker')}
                    </h3>
                    <p className="text-sm md:text-base text-white/80 text-center max-w-md">
                      {t('Hệ thống kiosk hiện đại đặt tại các điểm nóng du lịch & giao thông công cộng')}
                    </p>
                  </div>
                </div>

                {/* Sleek Overlay Badges */}
                <div className="absolute top-4 left-4 sm:top-6 sm:left-6 flex flex-col gap-2">
                  <div className="backdrop-blur-md bg-slate-950/80 dark:bg-slate-950/85 text-white px-4 py-2.5 rounded-xl border border-white/15 shadow-elevation-3 flex items-center gap-3">
                    <span className="relative flex items-center justify-center">
                      <span className="w-3 h-3 rounded-full bg-emerald-400"></span>
                      <span className="absolute w-3 h-3 rounded-full bg-emerald-400 animate-ping motion-reduce:animate-none opacity-75"></span>
                    </span>
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                        {totalActiveStations != null ? t('{n} trạm hoạt động', { n: totalActiveStations }) : t('Đang kết nối trạm')}
                      </div>
                      <div className="text-xs text-slate-200 truncate max-w-[260px] sm:max-w-xs">
                        {showcaseStationName}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Stats Badge */}
                <div className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6 hidden sm:flex items-center gap-3">
                  <div className="backdrop-blur-md bg-white/95 dark:bg-slate-900/90 text-on-surface px-5 py-3 rounded-xl border border-white/40 dark:border-white/15 shadow-elevation-3 flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                      <Zap className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-secondary">{t('Tốc độ mở tủ')}</div>
                      <div className="text-xl font-bold text-primary">{t('0.8 giây')}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Hero;
