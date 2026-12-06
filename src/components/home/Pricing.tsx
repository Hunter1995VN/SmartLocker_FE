import { useEffect, useMemo, useState } from 'react';
import { Check, Star, Ruler, Shield, Battery, ShieldCheck, Award } from 'lucide-react';
import { SELECT_SIZE_EVENT } from './Hero';
import { getStations } from '../../api/stationService';
import { useT } from '../../i18n';

/**
 * Pricing Component - Phần hiển thị kích cỡ tủ và bảng giá
 * Cải thiện visual hierarchy và spacing
 */
const Pricing = () => {
    const t = useT();
  const [livePrices, setLivePrices] = useState<{ S: number; M: number; L: number; varies: boolean }>({
    S: 10000,
    M: 20000,
    L: 30000,
    varies: false,
  });

  useEffect(() => {
    let alive = true;
    getStations()
      .then((list) => {
        if (!alive) return;
        const active = list.filter((s) => s.status === 'ACTIVE');
        const pickMin = (vals: (number | undefined)[], fallback: number) => {
          const valid = vals.filter((v): v is number => typeof v === 'number' && v > 0);
          return valid.length ? Math.min(...valid) : fallback;
        };
        const sVals = active.map((s) => s.priceS).filter((v): v is number => typeof v === 'number' && v > 0);
        const mVals = active.map((s) => s.priceM).filter((v): v is number => typeof v === 'number' && v > 0);
        const lVals = active.map((s) => s.priceL).filter((v): v is number => typeof v === 'number' && v > 0);
        const varies =
          new Set(sVals).size > 1 || new Set(mVals).size > 1 || new Set(lVals).size > 1;
        setLivePrices({
          S: pickMin(sVals, 10000),
          M: pickMin(mVals, 20000),
          L: pickMin(lVals, 30000),
          varies,
        });
      })
      .catch(() => { /* giữ giá mặc định khi mất kết nối */ });
    return () => { alive = false; };
  }, []);

  const sizes = useMemo(() => [
    {
      code: 'S',
      name: 'Size S',
      subtitle: t('(Nhỏ)'),
      category: t('Balo & Túi Xách'),
      codeName: 'S-BAY',
      description: t('Phù hợp balo laptop, túi xách du lịch, túi đồ mua sắm'),
      dimensions: '45 × 45 × 65 cm',
      price: livePrices.S,
      priceDay: livePrices.S * 7,
      capacity: t('1 balo lớn + 1 túi xách phụ kiện'),
      features: [
        t('Bảo hiểm hành lý theo từng đơn'),
        t('Mở tủ không giới hạn số lần'),
        t('Khóa điện tử solenoid bảo mật'),
      ],
      popular: false,
      color: 'blue',
    },
    {
      code: 'M',
      name: 'Size M',
      subtitle: t('(Tiêu Chuẩn)'),
      category: 'Vali Cabin 20"',
      codeName: 'M-BAY',
      description: t('Vali xách tay máy bay 20 inch, balo phượt cỡ lớn'),
      dimensions: '65 × 45 × 65 cm',
      price: livePrices.M,
      priceDay: livePrices.M * 7,
      capacity: t('1 vali xách tay 20" + áo khoác, quà lưu niệm'),
      features: [
        t('Cổng sạc pin dự phòng tích hợp trong tủ'),
        t('Bảo hiểm hành lý theo từng đơn'),
        t('Mở tủ không giới hạn số lần'),
        t('Cảm biến đóng/mở cửa từng ô tủ'),
      ],
      popular: true,
      color: 'primary',
    },
    {
      code: 'L',
      name: 'Size L',
      subtitle: t('(Cực Đại)'),
      category: t('Vali Lớn Ký Gửi'),
      codeName: 'L-BAY',
      description: t('Vali ký gửi 28-32 inch hoặc nhóm bạn gửi chung 2-3 kiện'),
      dimensions: '95 × 55 × 65 cm',
      price: livePrices.L,
      priceDay: livePrices.L * 7,
      capacity: t('1 vali lớn 28" + 1 balo kéo hoặc 2 vali cỡ vừa'),
      features: [
        t('Bảo hiểm hành lý theo từng đơn'),
        t('Mở tủ không giới hạn số lần'),
        t('Phù hợp nhóm 3-4 người'),
      ],
      popular: false,
      color: 'indigo',
    },
  ], [livePrices, t]);

  const guarantees = [
    { icon: ShieldCheck, text: t('Khóa điện tử Solenoid chịu lực cao') },
    { icon: Shield, text: t('Cảm biến đóng/mở cửa từng ô tủ') },
    { icon: Award, text: t('Tặng kèm bảo hiểm hành lý theo từng đơn') },
    { icon: Battery, text: t('Hỗ trợ kỹ thuật từ xa 24/7 tức thì') },
  ];

  return (
    <>
      {/* Pricing Section */}
      <section className="py-14 md:py-20 bg-surface" id="pricing">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          {/* Section Header */}
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-3xl md:text-4xl font-bold text-on-surface tracking-tight leading-tight mb-3 text-balance">
              {t('Kích Cỡ Tủ &')} <span className="text-gradient">{t('Bảng Giá Minh Bạch')}</span>
            </h2>
            <p className="text-base text-secondary max-w-2xl mx-auto">
              {t('Tính tiền theo giờ linh hoạt, không phụ phí ẩn, tích hợp bảo hiểm hành lý miễn phí theo từng đơn đặt.')}
            </p>
          </div>

          {/* Pricing Columns Matrix */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:gap-6 items-stretch">
            {sizes.map((size) => (
              <div 
                key={size.code}
                className={`relative rounded-2xl flex flex-col transition-all duration-300 ${
                  size.popular 
                    ? 'bg-white border-2 border-primary-container shadow-elevation-3 ring-4 ring-primary-container/10 z-10' 
                    : 'bg-white border border-outline-variant/40 shadow-elevation-1 hover:shadow-elevation-2 hover:-translate-y-0.5'
                }`}
              >
                {/* Popular Badge */}
                {size.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-20">
                    <div className="bg-primary-container text-white px-4 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider shadow-elevation-2 flex items-center gap-1.5 whitespace-nowrap">
                      <Star className="w-3 h-3 fill-white" />
                      {t('Phổ biến nhất')}
                    </div>
                  </div>
                )}

                <div className={`p-5 md:p-6 flex-1 ${size.popular ? 'pt-7' : ''}`}>
                  {/* Header */}
                  <div className="flex items-center justify-between mb-3.5">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      size.popular 
                        ? 'bg-primary-container text-white' 
                        : 'bg-surface-container-low text-secondary'
                    }`}>
                      {size.category}
                    </span>
                    <span className="text-xs font-mono text-secondary">{size.codeName}</span>
                  </div>

                  {/* Title */}
                  <div className="mb-2">
                    <h3 className="text-xl font-bold text-on-surface">
                      {size.name} <span className="text-secondary font-medium text-base">{size.subtitle}</span>
                    </h3>
                    <p className="text-xs sm:text-sm text-secondary mt-1 leading-relaxed">{size.description}</p>
                  </div>

                  {/* Price */}
                  <div className={`my-4 py-4 border-y ${size.popular ? 'border-primary/20 bg-primary-container/5 -mx-5 md:-mx-6 px-5 md:px-6' : 'border-outline-variant/30'}`}>
                    <div className="flex items-baseline gap-1.5">
                      {livePrices.varies && (
                        <span className="text-xs font-semibold text-secondary">{t('Từ')}</span>
                      )}
                      <span className={`text-3xl font-bold ${size.popular ? 'text-primary' : 'text-on-surface'}`}>
                        {size.price.toLocaleString()}{t('đ')}
                      </span>
                      <span className="text-sm text-secondary">{t('/ giờ')}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-secondary mt-1">
                      {t('hoặc gói trọn ngày')} <strong className="text-on-surface">{size.priceDay.toLocaleString()}{t('đ')}</strong>/24h
                    </p>
                    <div className="mt-2 flex items-center gap-1.5 text-xs">
                      <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 rounded-md font-semibold">{t('Tiết kiệm 30%')}</span>
                      <span className="text-secondary">{t('khi đặt trọn ngày')}</span>
                    </div>
                  </div>

                  {/* Dimensions Badge */}
                  <div className={`rounded-xl p-3 mb-4 flex items-center gap-3 ${
                    size.popular 
                      ? 'bg-primary-container/10 border border-primary/20' 
                      : 'bg-surface-container-low border border-outline-variant/30'
                  }`}>
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      size.popular ? 'bg-primary-container text-white' : 'bg-white text-primary'
                    }`}>
                      <Ruler className="w-4 h-4" />
                    </div>
                    <div>
                      <div className={`text-[11px] ${size.popular ? 'text-primary font-semibold' : 'text-secondary'}`}>
                        {t('Kích thước (C × R × S)')}
                      </div>
                      <div className="text-sm font-bold text-on-surface">{size.dimensions}</div>
                    </div>
                  </div>

                  {/* Capacity */}
                  <div className="mb-4">
                    <h4 className="text-[11px] font-bold text-secondary uppercase tracking-wider mb-1">{t('Sức chứa')}</h4>
                    <p className="text-xs sm:text-sm text-on-surface">{size.capacity}</p>
                  </div>

                  {/* Features list */}
                  <div>
                    <h4 className="text-[11px] font-bold text-secondary uppercase tracking-wider mb-2">{t('Quyền lợi bao gồm')}</h4>
                    <ul className="space-y-2">
                      {size.features.map((feature, index) => (
                        <li key={index} className="flex items-start gap-2 text-xs sm:text-sm text-on-surface">
                          <span className={`shrink-0 mt-0.5 w-4 h-4 rounded-full flex items-center justify-center ${
                            size.popular ? 'bg-primary-container text-white' : 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          }`}>
                            <Check className="w-2.5 h-2.5" strokeWidth={3} />
                          </span>
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* CTA Button */}
                <div className="p-5 md:p-6 pt-0 mt-auto">
                  <button
                    type="button"
                    onClick={() => {
                      // Chọn sẵn cỡ tủ trong widget tìm trạm rồi cuộn tới đó.
                      window.dispatchEvent(new CustomEvent(SELECT_SIZE_EVENT, { detail: size.code }));
                      document.getElementById('booking-widget')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className={`w-full py-3 rounded-xl text-sm sm:text-base font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      size.popular 
                        ? 'bg-primary-container hover:bg-on-primary-fixed-variant text-white shadow-elevation-2 hover:shadow-elevation-3' 
                        : 'bg-white hover:bg-primary-container text-primary hover:text-white border-2 border-primary'
                    }`}
                  >
                    {t('Chọn')} {size.name}
                  </button>
                  <p className="text-xs text-center text-secondary mt-2.5">
                    {t('Thanh toán linh hoạt • Hủy miễn phí trước 2h')}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Trust & Hardware Guarantees Row */}
          <div className="mt-10 bg-white rounded-2xl border border-outline-variant/30 p-5 md:p-6 shadow-elevation-1">
            <div className="text-center mb-6">
              <h3 className="text-lg font-bold text-on-surface">{t('Cam kết chất lượng phần cứng & dịch vụ')}</h3>
              <p className="text-sm text-secondary mt-1">{t('Mọi trạm SmartLocker đều đạt chuẩn an toàn quốc tế')}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {guarantees.map((item, index) => (
                <div key={index} className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-low/50 hover:bg-surface-container-low transition-colors">
                  <div className="shrink-0 w-10 h-10 rounded-xl bg-primary-container/10 text-primary flex items-center justify-center">
                    <item.icon className="w-5 h-5" />
                  </div>
                  <span className="text-sm font-semibold text-on-surface leading-tight">{item.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Pricing;
