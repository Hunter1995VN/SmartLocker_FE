import { Smartphone, QrCode, LockOpen, ArrowRight } from 'lucide-react';
import { useT } from '../../i18n';

/**
 * HowItWorks Component - Phần hướng dẫn 3 bước sử dụng dịch vụ
 * Cải thiện visual balance với connecting line
 */
const HowItWorks = () => {
    const t = useT();
  const steps = [
    {
      icon: Smartphone,
      step: t('BƯỚC 01'),
      title: t('Đặt tủ online trong 30s'),
      description: t('Truy cập website hoặc app, chọn trạm gần nhất, chọn kích cỡ tủ và thanh toán quét mã VietQR tự động xác nhận tức thì.'),
      highlighted: false,
      color: 'blue',
    },
    {
      icon: QrCode,
      step: t('BƯỚC 02'),
      title: t('Nhận vé số hóa JWS tức thì'),
      description: t('Mã QR kèm PIN dự phòng được cấp tự động. Công nghệ chữ ký số JWS mã hóa bảo mật chống sao chép và giả mạo.'),
      highlighted: true,
      color: 'primary',
    },
    {
      icon: LockOpen,
      step: t('BƯỚC 03'),
      title: t('Quét mã mở tủ tại trạm'),
      description: t('Đến trạm tủ thông minh, giơ mã QR trước camera Kiosk iPad. Cửa tủ tương ứng sẽ tự động bật mở ngay tức khắc.'),
      highlighted: false,
      color: 'emerald',
    },
  ];

  return (
    <>
      {/* How It Works Section */}
      <section className="py-14 md:py-20 bg-white" id="how-it-works">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          {/* Section Header */}
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-3xl md:text-4xl font-bold text-on-surface tracking-tight leading-tight mb-3 text-balance">
              {t('Quy Trình Gửi Đồ')} <span className="text-gradient">{t('3 Bước Dễ Dàng')}</span>
            </h2>
            <p className="text-base text-secondary">
              {t('Không cần xếp hàng, không cần tiền mặt, không lo mất chìa khóa vật lý.')}
            </p>
          </div>

          {/* Steps Grid with Connecting Line */}
          <div className="relative">
            {/* Connecting Dashed Line - Desktop only */}
            <div className="hidden md:block absolute top-[64px] left-[16%] right-[16%] h-0.5 z-0">
              <div className="w-full h-full border-t-2 border-dashed border-primary-container/40"></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 relative">
              {steps.map((step, index) => (
                <div 
                  key={index}
                  className="relative z-10"
                >
                  {/* Step Card */}
                  <div className={`rounded-2xl p-5 md:p-6 border transition-all h-full flex flex-col ${
                    step.highlighted 
                      ? 'bg-primary-container/5 dark:bg-blue-950/35 border-2 border-primary-container/40 dark:border-blue-500/40 shadow-elevation-2' 
                      : 'bg-white border border-outline-variant/40 shadow-elevation-1 hover-lift'
                  }`}>
                    {/* Step Number Circle */}
                    <div className="flex items-center justify-between mb-4">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-elevation-1 relative ${
                        step.highlighted 
                          ? 'bg-primary-container text-white' 
                          : 'bg-primary-container/10 text-primary'
                      }`}>
                        <step.icon className="w-7 h-7" />
                        {step.highlighted && (
                          <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-amber-400 text-amber-900 text-[10px] font-bold flex items-center justify-center border-2 border-white dark:border-slate-900 shadow-elevation-1">
                            ★
                          </span>
                        )}
                      </div>
                      <div className={`text-4xl font-bold ${
                        step.highlighted ? 'text-primary-container/30' : 'text-outline-variant/40'
                      }`}>
                        0{index + 1}
                      </div>
                    </div>

                    {/* Step Badge */}
                    <div className={`inline-block self-start px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider mb-3 ${
                      step.highlighted 
                        ? 'bg-primary-container text-white' 
                        : 'bg-surface-container-low text-secondary'
                    }`}>
                      {step.step}
                    </div>

                    {/* Title */}
                    <h3 className="text-xl font-bold text-on-surface mb-3 leading-tight">
                      {step.title}
                    </h3>

                    {/* Description */}
                    <p className="text-sm text-secondary leading-relaxed flex-1">
                      {step.description}
                    </p>

                    {/* Footer hint */}
                    {index < steps.length - 1 && (
                      <div className="hidden md:flex absolute -right-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white border-2 border-primary-container items-center justify-center z-20">
                        <ArrowRight className="w-4 h-4 text-primary" />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom CTA */}
          <div className="text-center mt-12">
            <a 
              href="#booking-widget" 
              className="inline-flex items-center gap-2 text-primary font-bold hover:underline"
            >
              {t('Bắt đầu đặt tủ ngay')}
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>
    </>
  );
};

export default HowItWorks;
