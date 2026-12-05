/**
 * AD-FE-02: UC-A02 — Operations Dashboard
 * Thẻ giám sát kết nối thiết bị IoT Clean UI: vòng tròn tỷ lệ online & thông số kết nối thực tế từ bảng IoTDevices.
 */
import { Cpu, CheckCircle2, Wifi, WifiOff, ArrowUpRight } from 'lucide-react';
import { useT } from '../../i18n';

interface IoTTelemetryCardProps {
    offlineDevicesCount: number;
    totalDevicesCount: number;
    isLoading: boolean;
}

export default function IoTTelemetryCard({
    offlineDevicesCount,
    totalDevicesCount,
    isLoading,
}: IoTTelemetryCardProps) {
    const t = useT();
    const totalDevices = Math.max(totalDevicesCount, 0);
    const boundedOffline = Math.min(Math.max(0, offlineDevicesCount), totalDevices || offlineDevicesCount);
    const onlineDevices = Math.max(0, totalDevices - boundedOffline);
    const uptimeRate =
        totalDevices > 0
            ? Math.min(100, Math.max(0, +((onlineDevices / totalDevices) * 100).toFixed(1)))
            : 100;

    const isHealthy = boundedOffline === 0;

    // Donut SVG constants
    const radius = 44;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (uptimeRate / 100) * circumference;

    const ringStroke =
        uptimeRate >= 90
            ? 'var(--chart-emerald)'
            : uptimeRate >= 70
            ? 'var(--chart-amber)'
            : 'var(--chart-rose)';

    return (
        <div className="bg-surface-container-lowest border border-outline-soft rounded-2xl p-5 shadow-xs hover:shadow-elevation-2 hover:border-outline-variant transition-all flex flex-col justify-between h-full select-none">
            {/* Header */}
            <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/70 flex items-center justify-center shrink-0">
                        <Cpu className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                        <h2 className="text-sm font-bold text-on-surface tracking-tight truncate">
                            {t('Giám sát thiết bị IoT')}
                        </h2>
                        <p className="text-xs text-on-surface-muted truncate">
                            {t('ESP32 & cảm biến cửa ({count} thiết bị)', { count: totalDevices })}
                        </p>
                    </div>
                </div>
                <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 ${
                        isHealthy
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                >
                    <span className={`w-1.5 h-1.5 rounded-full ${isHealthy ? 'bg-emerald-500' : 'bg-rose-500 animate-pulse'}`} />
                    {isHealthy ? t('Ổn định') : t('Cảnh báo')}
                </span>
            </div>

            {isLoading ? (
                <div className="py-12 flex flex-col items-center justify-center space-y-2">
                    <div className="w-7 h-7 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
                    <p className="text-xs text-on-surface-muted">{t('Đang kiểm tra kết nối thiết bị...')}</p>
                </div>
            ) : (
                <div className="my-5 flex flex-col items-center gap-5">
                    {/* Center Ring Gauge */}
                    <div className="relative w-32 h-32 flex items-center justify-center">
                        <svg className="w-full h-full -rotate-90" viewBox="0 0 112 112">
                            <circle
                                cx="56"
                                cy="56"
                                r={radius}
                                stroke="var(--chart-grid)"
                                strokeWidth="10"
                                fill="transparent"
                            />
                            <circle
                                cx="56"
                                cy="56"
                                r={radius}
                                stroke={ringStroke}
                                strokeWidth="10"
                                strokeDasharray={circumference}
                                strokeDashoffset={strokeDashoffset}
                                strokeLinecap="round"
                                fill="transparent"
                                className="transition-all duration-700"
                            />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                            <span className="text-2xl font-extrabold text-on-surface tabular-nums leading-none">
                                {uptimeRate}%
                            </span>
                            <span className="text-[11px] font-semibold text-on-surface-muted mt-1">
                                {t('Tỷ lệ trực tuyến')}
                            </span>
                        </div>
                    </div>

                    {/* 2 Clean Metric Tiles */}
                    <div className="grid grid-cols-2 gap-2.5 w-full text-xs">
                        <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/70">
                            <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                                <Wifi className="w-3.5 h-3.5 shrink-0" />
                                <span>{t('Đang kết nối')}</span>
                            </div>
                            <p className="text-xl font-extrabold text-on-surface tabular-nums mt-1.5">
                                {onlineDevices}
                                <span className="text-xs font-medium text-on-surface-muted ml-1">{t('thiết bị')}</span>
                            </p>
                        </div>

                        <div
                            className={`p-3 rounded-xl border ${
                                boundedOffline > 0
                                    ? 'bg-rose-50/70 border-rose-200'
                                    : 'bg-surface-container-low border-outline-soft'
                            }`}
                        >
                            <div
                                className={`flex items-center gap-1.5 font-semibold ${
                                    boundedOffline > 0 ? 'text-rose-700' : 'text-on-surface-variant'
                                }`}
                            >
                                <WifiOff className="w-3.5 h-3.5 shrink-0" />
                                <span>{t('Mất kết nối')}</span>
                            </div>
                            <p
                                className={`text-xl font-extrabold tabular-nums mt-1.5 ${
                                    boundedOffline > 0 ? 'text-rose-600' : 'text-on-surface'
                                }`}
                            >
                                {boundedOffline}
                                <span className="text-xs font-medium text-on-surface-muted ml-1">{t('thiết bị')}</span>
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Footer Link */}
            <div className="pt-3 border-t border-outline-soft flex items-center justify-between text-xs text-on-surface-muted">
                <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>{t('Giao thức MQTT thời gian thực')}</span>
                </span>
                <span className="inline-flex items-center gap-0.5 font-semibold text-primary">
                    <span>{t('Chi tiết')}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
            </div>
        </div>
    );
}
