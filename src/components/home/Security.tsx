import { openLegal } from '../../utils/contact';
import { Shield, WifiOff, CreditCard, RefreshCw, ShieldCheck, AlertCircle, ArrowRight, Sparkles } from 'lucide-react';
import { useT } from '../../i18n';

/**
 * Security Component - Phần giới thiệu tính năng bảo mật và công nghệ
 * Bento grid layout cải thiện cân bằng visual
 */
const Security = () => {
    const t = useT();
  return (
    <>
      {/* Security Section */}
      <section className="py-20 md:py-28 bg-surface-container-low" id="security">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          {/* Section Header */}
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-on-surface tracking-tight leading-tight mb-4 text-balance">
              {t('Bảo Mật &')} <span className="text-gradient">{t('Công Nghệ Đi Đầu')}</span>
            </h2>
            <p className="text-base sm:text-lg text-secondary">
              {t('Được thiết kế theo tiêu chuẩn an ninh phần cứng và mật mã học hiện đại nhất.')}
            </p>
          </div>

          {/* Bento Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Card 1: Large (col-span-7) - Offline Token */}
 <div className={`lg:col-span-7 bg-primary-container rounded-3xl p-8 md:p-10 shadow-elevation-3 flex flex-col justify-between text-white relative overflow-hidden`}>
              {/* Decorative elements */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-32 translate-x-32"></div>
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full blur-2xl translate-y-24 -translate-x-24"></div>
              
              <div className="relative z-10">
                {/* Icon */}
                <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center mb-6 shadow-elevation-2">
                  <WifiOff className="w-7 h-7" />
                </div>

                {/* Badge */}
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-emerald-100 text-xs font-bold mb-4">
                  <Sparkles className="w-3 h-3" />
                  {t('Bản quyền công nghệ')}
                </span>

                {/* Title */}
                <h3 className="text-2xl md:text-3xl font-bold mt-2 mb-3 leading-tight">
                  {t('Mở tủ Offline độc quyền — Kể cả khi mất kết nối Internet')}
                </h3>

                {/* Description */}
                <p className="text-white/80 leading-relaxed text-sm md:text-base mb-6">
                  {t('Trạm tủ thông minh tích hợp chip vi xử lý nhúng lưu trữ Public Key Cryptographic cục bộ. Khi điện thoại bạn mất mạng 4G/WiFi hoặc trạm bị nghẽn mạng, thuật toán JWS (JSON Web Signature) vẫn giải mã token và mở tủ ngay lập tức trong 0.5s.')}
                </p>
              </div>

              {/* Footer */}
              <div className="relative z-10 mt-6 pt-6 border-t border-white/20 flex items-center justify-between text-xs font-mono flex-wrap gap-2">
                <span className="text-white/70">{t('CHỮ KÝ MẬT MÃ ED25519')}</span>
                <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  {t('HOẠT ĐỘNG 100% OFFLINE')}
                </span>
              </div>
            </div>

            {/* Card 2: (col-span-5) - Sensors 24/7 */}
            <div className={`lg:col-span-5 bg-white rounded-3xl p-8 border border-outline-variant/40 shadow-elevation-1 hover-lift flex flex-col justify-between`}>
              <div>
                <div className="w-14 h-14 rounded-2xl bg-primary-container/10 text-primary flex items-center justify-center mb-6">
                  <Shield className="w-7 h-7" />
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-on-surface mb-3 leading-tight">
                  {t('Giám sát cửa từng ô tủ 24/7')}
                </h3>
                <p className="text-sm text-secondary leading-relaxed">
                  {t('Mỗi ô tủ có cảm biến cửa báo trạng thái đóng hoặc mở. Hệ thống chỉ xác nhận gửi đồ hoặc lấy đồ khi cửa thật sự đã mở rồi đóng, và ghi lại mọi sự kiện cửa để nhân viên kiểm tra khi có sự cố.')}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-outline-variant/30 flex items-center gap-2 text-sm font-bold text-primary">
                <AlertCircle className="w-4 h-4" />
                <span>{t('Sự kiện cửa được ghi lại theo thời gian thực')}</span>
              </div>
            </div>

            {/* Card 3: (col-span-5) - VietQR */}
            <div className={`lg:col-span-5 bg-white rounded-3xl p-8 border border-outline-variant/40 shadow-elevation-1 hover-lift flex flex-col justify-between`}>
              <div>
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-6">
                  <CreditCard className="w-7 h-7" />
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-on-surface mb-3 leading-tight">
                  {t('Thanh toán tức thì VietQR Napas')}
                </h3>
                <p className="text-sm text-secondary leading-relaxed">
                  {t('Tích hợp cổng thanh toán ngân hàng quốc gia. Tự động xác thực giao dịch sau 2 giây bằng chuyển khoản Mobile Banking.')}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-outline-variant/30">
                <div className="text-xs text-secondary mb-2 font-semibold uppercase tracking-wider">{t('Hỗ trợ')}</div>
                <div className="flex items-center gap-2 flex-wrap text-sm">
                  {['Vietcombank', 'Techcombank', 'MBBank', 'Apple Pay'].map((bank, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-md bg-surface-container-low text-on-surface font-semibold text-xs">
                      {bank}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Card 4: Large (col-span-7) - Refund */}
            <div className="lg:col-span-7 bg-gradient-to-br from-emerald-50 via-teal-50/60 to-white rounded-3xl p-8 md:p-10 border border-emerald-200/70 shadow-elevation-1 flex flex-col justify-between relative overflow-hidden">
              <div className="absolute -top-12 -right-12 w-56 h-56 bg-emerald-200/35 rounded-full blur-3xl pointer-events-none"></div>
              
              <div className="relative z-10">
                <div className="flex items-center justify-between gap-3 mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-elevation-2">
                    <RefreshCw className="w-7 h-7" />
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-emerald-200 text-emerald-700 text-xs font-bold shadow-xs">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {t('Hoàn tiền minh bạch')}
                  </span>
                </div>

                <h3 className="text-2xl md:text-3xl font-bold text-on-surface mb-3 leading-tight">
                  {t('Chính sách hoàn tiền linh hoạt lên đến 100%')}
                </h3>
                <p className="text-secondary leading-relaxed text-sm md:text-base mb-6">
                  {t('Đổi lịch trình phút chót? Hệ thống hỗ trợ hủy đơn linh hoạt theo mốc giờ với quy trình đối soát và hoàn tiền minh bạch, rõ ràng, không thu phí ẩn.')}
                </p>

                {/* 3 Refund Tiers */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                  <div className="rounded-2xl bg-white/90 border border-emerald-200/70 p-4 shadow-xs">
                    <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider block">{t('Trước 2 giờ')}</span>
                    <div className="text-xl font-extrabold text-emerald-600 mt-1">{t('Hoàn 100%')}</div>
                    <p className="text-xs text-secondary mt-1 leading-relaxed">{t('Hủy miễn phí hoàn toàn trước giờ hẹn.')}</p>
                  </div>
                  <div className="rounded-2xl bg-white/90 border border-emerald-200/70 p-4 shadow-xs">
                    <span className="text-xs font-bold text-amber-700 uppercase tracking-wider block">{t('30 phút – 2 giờ')}</span>
                    <div className="text-xl font-extrabold text-amber-600 mt-1">{t('Hoàn 50%')}</div>
                    <p className="text-xs text-secondary mt-1 leading-relaxed">{t('Hỗ trợ hoàn một nửa khi đổi kế hoạch sát giờ.')}</p>
                  </div>
                  <div className="rounded-2xl bg-white/90 border border-emerald-200/70 p-4 shadow-xs">
                    <span className="text-xs font-bold text-primary uppercase tracking-wider block">VietQR / PayOS</span>
                    <div className="text-xl font-extrabold text-on-surface mt-1">{t('0đ phí ẩn')}</div>
                    <p className="text-xs text-secondary mt-1 leading-relaxed">{t('Hoàn về đúng tài khoản đã thanh toán.')}</p>
                  </div>
                </div>
              </div>

              <div className="relative z-10 pt-4 border-t border-emerald-200/60 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-700">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>{t('Cam kết minh bạch tài chính tuyệt đối')}</span>
                </div>
                <a href="#support" onClick={(e) => { e.preventDefault(); openLegal('privacy'); }} className="text-sm font-bold text-primary hover:underline inline-flex items-center gap-1 py-2">
                  {t('Tìm hiểu thêm')}
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Security;
