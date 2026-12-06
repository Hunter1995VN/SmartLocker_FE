/**
 * THIẾT LẬP THÔNG BÁO: Thiết lập tùy chọn kênh nhận thông báo (Email, WebPush)
 * Modal cấu hình kênh nhận thông báo & loại cảnh báo cho Traveler.
 */
import React, { useState, useEffect } from 'react';
import {
    Bell,
    Mail,
    Globe,
    CheckCircle2,
    ShieldAlert,
    Clock,
    Sparkles,
    X,
    Save,
} from 'lucide-react';
import notificationPreferenceService, {
    DEFAULT_NOTIFICATION_PREFS,
} from '../../api/notificationPreferenceService';
import type { NotificationPreferenceDto } from '../../api/notificationPreferenceService';
import ModalOverlay from '../ui/ModalOverlay';
import { useT } from '../../i18n';

interface NotificationPreferencesModalProps {
    isOpen: boolean;
    onClose: () => void;
}

function ToggleSwitch({
    checked,
    label,
}: {
    checked: boolean;
    label: string;
}) {
    return (
        <span
            role="switch"
            aria-checked={checked}
            aria-label={label}
            className={`relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors duration-200 ${
                checked
                    ? 'bg-primary-container'
                    : 'bg-surface-container-highest border border-outline-soft'
            }`}
        >
            <span
                className={`inline-block size-4 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                    checked ? 'translate-x-5' : 'translate-x-1'
                }`}
            />
        </span>
    );
}

export const NotificationPreferencesModal: React.FC<NotificationPreferencesModalProps> = ({
    isOpen,
    onClose,
}) => {
    const t = useT();
    const [prefs, setPrefs] = useState<NotificationPreferenceDto>(DEFAULT_NOTIFICATION_PREFS);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saveMessage, setSaveMessage] = useState<string | null>(null);

    useEffect(() => {
        if (!isOpen) return;
        let mounted = true;
        setSaveMessage(null);
        setIsLoading(true);
        notificationPreferenceService
            .getPreferences()
            .then((data) => {
                if (mounted) {
                    setPrefs(data);
                    setIsLoading(false);
                }
            })
            .catch(() => {
                if (mounted) setIsLoading(false);
            });
        return () => {
            mounted = false;
        };
    }, [isOpen]);

    if (!isOpen) return null;

    const handleToggleChannel = async (key: 'enableEmail' | 'enableWebPush') => {
        if (key === 'enableWebPush' && !prefs.enableWebPush && 'Notification' in window) {
            try {
                await Notification.requestPermission();
            } catch {
                // Ignore browser permission error
            }
        }
        setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
        setSaveMessage(null);
    };

    const handleToggleAlert = (
        key: 'bookingConfirmAlert' | 'checkInReminderAlert' | 'expiryWarningAlert' | 'promotionalAlert'
    ) => {
        setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
        setSaveMessage(null);
    };

    const handleSave = async () => {
        setIsSaving(true);
        setSaveMessage(null);
        const res = await notificationPreferenceService.updatePreferences({ ...prefs, enableSms: false });
        setPrefs(res.data);
        setSaveMessage(res.message);
        setIsSaving(false);
    };

    return (
        <ModalOverlay onClose={onClose}>
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-soft max-w-lg w-full shadow-elevation-3 overflow-hidden animate-fade-in-down">
                {/* Clean Dialog Header */}
                <div className="px-6 py-4 border-b border-outline-soft flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="size-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                            <Bell className="w-5 h-5 text-primary" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-base font-bold text-on-surface leading-snug">
                                {t('Thiết Lập Kênh Nhận Thông Báo')}
                            </h2>
                            <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                                {t('Tùy chỉnh nhận mã PIN mở tủ, nhắc hẹn check-in & cảnh báo quá hạn')}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t('Đóng')}
                        className="size-8 rounded-lg text-on-surface-muted hover:text-on-surface hover:bg-surface-container flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Body */}
                <div className="px-6 py-5 space-y-5 max-h-[75vh] overflow-y-auto">
                    {isLoading ? (
                        <div className="py-10 text-center text-xs text-on-surface-muted">
                            {t('Đang tải cấu hình thông báo của bạn...')}
                        </div>
                    ) : (
                        <>
                            {/* Section 1: Channels */}
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-on-surface-muted mb-2.5">
                                    {t('1. Kênh Nhận Thông Báo (Channels)')}
                                </p>
                                <div className="space-y-2.5">
                                    {/* Email Channel */}
                                    <button
                                        type="button"
                                        onClick={() => void handleToggleChannel('enableEmail')}
                                        className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3.5 cursor-pointer ${
                                            prefs.enableEmail
                                                ? 'border-primary/40 bg-primary/5'
                                                : 'border-outline-soft bg-surface-container-low/50 hover:bg-surface-container-low'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3 min-w-0 flex-1">
                                            <div
                                                className={`size-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                                    prefs.enableEmail
                                                        ? 'bg-primary-container text-white'
                                                        : 'bg-surface-container text-on-surface-muted'
                                                }`}
                                            >
                                                <Mail className="w-4 h-4" />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-xs font-bold text-on-surface">
                                                    {t('Email Điện Tử (Gmail SMTP)')}
                                                </p>
                                                <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                                                    {t('Nhận vé QR, mã PIN 6 số, hóa đơn điện tử & biên bản thanh toán')}
                                                </p>
                                            </div>
                                        </div>
                                        <ToggleSwitch
                                            checked={prefs.enableEmail}
                                            label={t('Email Điện Tử (Gmail SMTP)')}
                                        />
                                    </button>

                                    {/* WebPush Channel */}
                                    <button
                                        type="button"
                                        onClick={() => void handleToggleChannel('enableWebPush')}
                                        className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3.5 cursor-pointer ${
                                            prefs.enableWebPush
                                                ? 'border-primary/40 bg-primary/5'
                                                : 'border-outline-soft bg-surface-container-low/50 hover:bg-surface-container-low'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3 min-w-0 flex-1">
                                            <div
                                                className={`size-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                                    prefs.enableWebPush
                                                        ? 'bg-primary-container text-white'
                                                        : 'bg-surface-container text-on-surface-muted'
                                                }`}
                                            >
                                                <Globe className="w-4 h-4" />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-xs font-bold text-on-surface">
                                                    {t('Thông Báo Đẩy Trình Duyệt (WebPush)')}
                                                </p>
                                                <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                                                    {t('Thông báo tức thì trên trình duyệt khi cửa tủ đóng/mở hoặc thanh toán xong')}
                                                </p>
                                            </div>
                                        </div>
                                        <ToggleSwitch
                                            checked={prefs.enableWebPush}
                                            label={t('Thông Báo Đẩy Trình Duyệt (WebPush)')}
                                        />
                                    </button>
                                </div>
                            </div>

                            {/* Section 2: Alert Event Types */}
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-on-surface-muted mb-2.5">
                                    {t('2. Tùy Chọn Loại Sự Kiện Cảnh Báo')}
                                </p>
                                <div className="bg-surface-container-low/60 rounded-xl border border-outline-soft divide-y divide-outline-soft overflow-hidden text-xs">
                                    <button
                                        type="button"
                                        onClick={() => handleToggleAlert('bookingConfirmAlert')}
                                        className="w-full text-left px-3.5 py-3 flex items-center justify-between gap-3 hover:bg-surface-container/60 transition-colors cursor-pointer"
                                    >
                                        <span className="flex items-center gap-2.5 font-semibold text-on-surface min-w-0">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                            <span>{t('Xác nhận đặt tủ & Cấp mã PIN 6 số')}</span>
                                        </span>
                                        <ToggleSwitch
                                            checked={prefs.bookingConfirmAlert}
                                            label={t('Xác nhận đặt tủ & Cấp mã PIN 6 số')}
                                        />
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleToggleAlert('checkInReminderAlert')}
                                        className="w-full text-left px-3.5 py-3 flex items-center justify-between gap-3 hover:bg-surface-container/60 transition-colors cursor-pointer"
                                    >
                                        <span className="flex items-center gap-2.5 font-semibold text-on-surface min-w-0">
                                            <Clock className="w-4 h-4 text-primary shrink-0" />
                                            <span>{t('Nhắc nhở thời gian giữ chỗ 30 phút & Sắp hết giờ thuê')}</span>
                                        </span>
                                        <ToggleSwitch
                                            checked={prefs.checkInReminderAlert}
                                            label={t('Nhắc nhở thời gian giữ chỗ 30 phút & Sắp hết giờ thuê')}
                                        />
                                    </button>

                                    <div className="px-3.5 py-3 flex items-center justify-between gap-3 bg-warning-container/45">
                                        <span className="flex items-center gap-2.5 font-semibold text-on-surface min-w-0">
                                            <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
                                            <span>{t('Cảnh báo quá hạn lưu trữ & Niêm phong 72h (Bắt buộc)')}</span>
                                        </span>
                                        <span className="text-[11px] font-bold uppercase tracking-wide px-2.5 py-0.5 rounded-md bg-warning-container text-on-warning-container border border-amber-400/25 shrink-0 whitespace-nowrap">
                                            {t('Luôn bật')}
                                        </span>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => handleToggleAlert('promotionalAlert')}
                                        className="w-full text-left px-3.5 py-3 flex items-center justify-between gap-3 hover:bg-surface-container/60 transition-colors cursor-pointer"
                                    >
                                        <span className="flex items-center gap-2.5 font-semibold text-on-surface min-w-0">
                                            <Sparkles className="w-4 h-4 text-purple-500 shrink-0" />
                                            <span>{t('Nhận mã giảm giá & Ưu đãi trạm mới')}</span>
                                        </span>
                                        <ToggleSwitch
                                            checked={prefs.promotionalAlert}
                                            label={t('Nhận mã giảm giá & Ưu đãi trạm mới')}
                                        />
                                    </button>
                                </div>
                            </div>

                            {saveMessage && (
                                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                    <span>{saveMessage}</span>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-4 bg-surface-container-low border-t border-outline-soft flex items-center justify-end gap-2.5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 px-4 rounded-xl border border-outline-soft bg-surface-container-lowest hover:bg-surface-container text-on-surface text-xs font-semibold transition-colors cursor-pointer"
                    >
                        {t('Đóng')}
                    </button>
                    <button
                        type="button"
                        onClick={() => void handleSave()}
                        disabled={isSaving}
                        className="h-9 px-4 rounded-xl bg-primary-container hover:bg-on-primary-fixed-variant text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                    >
                        <Save className="w-3.5 h-3.5" />
                        <span>{isSaving ? t('Đang lưu...') : t('Lưu Thiết Lập Thông Báo')}</span>
                    </button>
                </div>
            </div>
        </ModalOverlay>
    );
};

export default NotificationPreferencesModal;
