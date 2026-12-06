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
      <section className="py-14 md:py-20 bg-surface-container-low" id="security">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          {/* Section Header */}
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-3xl md:text-4xl font-bold text-on-surface tracking-tight leading-tight mb-3 text-balance">
              {t('Bảo Mật &')} <span className="text-gradient">{t('Công Nghệ Đi Đầu')}</span>
            </h2>
            <p className="text-base text-secondary">
              {t('Được thiết kế theo tiêu chuẩn an ninh phần cứng và mật mã học hiện đại nhất.')}
            </p>
          </div>

          {/* Bento Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Card 1: Large (col-span-7) - Offline Token */}
            <div className="lg:col-span-7 bg-primary-container rounded-2xl p-6 md:p-7 shadow-elevation-2 flex flex-col justify-between text-white relative overflow-hidden">
              {/* Decorative elements */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-32 translate-x-32"></div>
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full blur-2xl translate-y-24 -translate-x-24"></div>
              
              <div className="relative z-10">
                {/* Icon */}
                <div className="w-12 h-12 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center mb-4 shadow-elevation-1">
                  <WifiOff className="w-6 h-6" />
                </div>

                {/* Badge */}
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-emerald-100 text-xs font-bold mb-3">
                  <Sparkles className="w-3 h-3" />
                  {t('Bản quyền công nghệ')}
                </span>

                {/* Title */}
                <h3 className="text-xl md:text-2xl font-bold mt-1 mb-2.5 leading-tight">
                  {t('Mở tủ Offline độc quyền — Kể cả khi mất kết nối Internet')}
                </h3>

                {/* Description */}
                <p className="text-white/80 leading-relaxed text-sm mb-4">
                  {t('Trạm tủ thông minh tích hợp chip vi xử lý nhúng lưu trữ Public Key Cryptographic cục bộ. Khi điện thoại bạn mất mạng 4G/WiFi hoặc trạm bị nghẽn mạng, thuật toán JWS (JSON Web Signature) vẫn giải mã token và mở tủ ngay lập tức trong 0.5s.')}
                </p>
              </div>

              {/* Footer */}
              <div className="relative z-10 mt-4 pt-4 border-t border-white/20 flex items-center justify-between text-xs font-mono flex-wrap gap-2">
                <span className="text-white/70">{t('CHỮ KÝ MẬT MÃ ED25519')}</span>
                <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  {t('HOẠT ĐỘNG 100% OFFLINE')}
                </span>
              </div>
            </div>

            {/* Card 2: (col-span-5) - Sensors 24/7 */}
            <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-outline-variant/40 shadow-elevation-1 hover-lift flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-xl bg-primary-container/10 text-primary flex items-center justify-center mb-4">
                  <Shield className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-on-surface mb-2.5 leading-tight">
                  {t('Giám sát cửa từng ô tủ 24/7')}
                </h3>
                <p className="text-sm text-secondary leading-relaxed">
                  {t('Mỗi ô tủ có cảm biến cửa báo trạng thái đóng hoặc mở. Hệ thống chỉ xác nhận gửi đồ hoặc lấy đồ khi cửa thật sự đã mở rồi đóng, và ghi lại mọi sự kiện cửa để nhân viên kiểm tra khi có sự cố.')}
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-outline-variant/30 flex items-center gap-2 text-xs sm:text-sm font-bold text-primary">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{t('Sự kiện cửa được ghi lại theo thời gian thực')}</span>
              </div>
            </div>

            {/* Card 3: (col-span-5) - VietQR */}
            <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-outline-variant/40 shadow-elevation-1 hover-lift flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
                  <CreditCard className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-on-surface mb-2.5 leading-tight">
                  {t('Thanh toán tức thì VietQR Napas')}
                </h3>
                <p className="text-sm text-secondary leading-relaxed">
                  {t('Tích hợp cổng thanh toán ngân hàng quốc gia. Tự động xác thực giao dịch sau 2 giây bằng chuyển khoản Mobile Banking.')}
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-outline-variant/30">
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
            <div className="lg:col-span-7 bg-gradient-to-br from-emerald-50 via-teal-50/60 to-white dark:from-emerald-950/45 dark:via-teal-950/25 dark:to-slate-900/90 rounded-2xl p-6 md:p-7 border border-emerald-200/70 dark:border-emerald-500/25 shadow-elevation-1 flex flex-col justify-between relative overflow-hidden">
              <div className="absolute -top-12 -right-12 w-56 h-56 bg-emerald-200/35 dark:bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
              
              <div className="relative z-10">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-elevation-1">
                    <RefreshCw className="w-6 h-6" />
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold shadow-xs">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {t('Hoàn tiền minh bạch')}
                  </span>
                </div>

                <h3 className="text-xl md:text-2xl font-bold text-on-surface mb-2 leading-tight">
                  {t('Chính sách hoàn tiền linh hoạt lên đến 100%')}
                </h3>
                <p className="text-secondary leading-relaxed text-sm mb-4">
                  {t('Đổi lịch trình phút chót? Hệ thống hỗ trợ hủy đơn linh hoạt theo mốc giờ với quy trình đối soát và hoàn tiền minh bạch, rõ ràng, không thu phí ẩn.')}
                </p>

                {/* 3 Refund Tiers */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-4">
                  <div className="rounded-xl bg-white/90 dark:bg-slate-900/75 border border-emerald-200/70 dark:border-emerald-500/20 p-3 shadow-xs">
                    <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider block">{t('Trước 2 giờ')}</span>
                    <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">{t('Hoàn 100%')}</div>
                    <p className="text-xs text-secondary mt-0.5 leading-relaxed">{t('Hủy miễn phí hoàn toàn trước giờ hẹn.')}</p>
                  </div>
                  <div className="rounded-xl bg-white/90 dark:bg-slate-900/75 border border-emerald-200/70 dark:border-amber-500/20 p-3 shadow-xs">
                    <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wider block">{t('30 phút – 2 giờ')}</span>
                    <div className="text-lg font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">{t('Hoàn 50%')}</div>
                    <p className="text-xs text-secondary mt-0.5 leading-relaxed">{t('Hỗ trợ hoàn một nửa khi đổi kế hoạch sát giờ.')}</p>
                  </div>
                  <div className="rounded-xl bg-white/90 dark:bg-slate-900/75 border border-emerald-200/70 dark:border-blue-500/20 p-3 shadow-xs">
                    <span className="text-[11px] font-bold text-primary uppercase tracking-wider block">VietQR / PayOS</span>
                    <div className="text-lg font-extrabold text-on-surface mt-0.5">{t('0đ phí ẩn')}</div>
                    <p className="text-xs text-secondary mt-0.5 leading-relaxed">{t('Hoàn về đúng tài khoản đã thanh toán.')}</p>
                  </div>
                </div>
              </div>

              <div className="relative z-10 pt-4 border-t border-emerald-200/60 dark:border-emerald-500/20 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>{t('Cam kết minh bạch tài chính tuyệt đối')}</span>
                </div>
                <a href="#support" onClick={(e) => { e.preventDefault(); openLegal('refund'); }} className="text-sm font-bold text-primary hover:underline inline-flex items-center gap-1 py-2">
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
