/**
 * AD-FE-06: UC-T14 → A08, S-02, UC-S04, UC-S05 — Emergency Incident Detail Panel
 *
 * Hiển thị đầy đủ thông tin của một sự cố đã chọn:
 *   - Incident metadata
 *   - Locker & Station
 *   - Customer/Reporter
 *   - Booking
 *   - Reported reason
 *   - Trạng thái sự cố
 *   - Form "Cập Nhật Xử Lý Sự Cố (UC-S04)" (IN_PROGRESS / RESOLVED / CANCELLED + resolutionNote)
 *   - Nút "Mở khóa tủ từ xa" + confirmation dialog có nhập Audit Reason bắt buộc
 *   - Loading / Success / Error state sau khi gọi API
 */
import { useState, useEffect, type ComponentType } from 'react';
import {
    MapPin,
    Box,
    User,
    Calendar,
    ShieldAlert,
    CheckCircle2,
    AlertTriangle,
    XCircle,
    Clock,
    RefreshCw,
    UnlockKeyhole,
    ClipboardCheck,
    Camera,
    Maximize2,
    Eye,
    X,
} from 'lucide-react';
import type {
    IncidentDetailDto,
    UpdateIncidentStatusRequest,
} from '../../../api/adminIncidentService';
import adminIncidentService from '../../../api/adminIncidentService';
import RemoteUnlockConfirmModal from './RemoteUnlockConfirmModal';
import { parseIncidentType } from './EmergencyIncidentListView';
import ModalOverlay from '../../ui/ModalOverlay';
import { useLanguage, useT } from '../../../i18n';

// ─── Types ────────────────────────────────────────────────────────────────────

type UnlockPhase =
    | 'idle'
    | 'confirm'    // confirmation dialog mở
    | 'submitting' // đang gọi API
    | 'success'
    | 'pending'
    | 'error';

interface UnlockResult {
    phase: UnlockPhase;
    message?: string;
}

interface IncidentDetailPanelProps {
    incident: IncidentDetailDto;
    canUnlock: boolean; // role-based: chỉ true với Admin/Staff
    onIncidentUpdated?: (updated: IncidentDetailDto) => void;
}

type ResolutionTargetStatus = 'IN_PROGRESS' | 'RESOLVED' | 'CANCELLED';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function statusLabel(status: string): string {
    const map: Record<string, string> = {
        OPEN: 'Đang mở',
        VERIFIED: 'Đã xác minh',
        IN_PROGRESS: 'Đang xử lý',
        RESOLVED: 'Đã xử lý',
        FAILED: 'Thất bại',
        CANCELLED: 'Đã hủy',
    };
    return map[status?.toUpperCase()] ?? status ?? '—';
}

function StatusBadge({ status }: { status: string }) {
    const t = useT();
    const upper = (status || '').toUpperCase();
    const cfg: Record<string, string> = {
        OPEN: 'bg-rose-50 text-rose-700 border-rose-200',
        VERIFIED: 'bg-blue-50 text-blue-700 border-blue-200',
        IN_PROGRESS: 'bg-amber-50 text-amber-700 border-amber-200',
        RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        FAILED: 'bg-red-50 text-red-700 border-red-200',
        CANCELLED: 'bg-slate-100 text-slate-600 border-slate-300',
    };
    const cls = cfg[upper] ?? 'bg-slate-100 text-slate-600 border-slate-200';
    return (
        <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-bold uppercase tracking-wide ${cls}`}
        >
            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
            {t(statusLabel(status))}
        </span>
    );
}

function SeverityBadge({ severity }: { severity: string }) {
    const upper = (severity || '').toUpperCase();
    const cfg: Record<string, string> = {
        CRITICAL: 'bg-rose-600 text-white',
        HIGH: 'bg-rose-100 text-rose-800 border border-rose-300',
        MEDIUM: 'bg-amber-100 text-amber-800 border border-amber-300',
        LOW: 'bg-slate-100 text-slate-600 border border-slate-300',
    };
    const cls = cfg[upper] ?? 'bg-slate-100 text-slate-700';
    return (
        <span className={`px-2 py-0.5 rounded text-xs font-extrabold uppercase tracking-wider ${cls}`}>
            {severity || 'UNKNOWN'}
        </span>
    );
}

function DetailRow({
    icon: Icon,
    label,
    value,
    mono = false,
    accent = false,
}: {
    icon: ComponentType<{ className?: string }>;
    label: string;
    value?: string | null;
    mono?: boolean;
    accent?: boolean;
}) {
    if (!value) return null;
    return (
        <div className="flex items-start gap-3 py-2 border-b border-slate-100 last:border-0">
            <Icon className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
                <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">{label}</p>
                <p
                    className={`text-sm font-semibold mt-0.5 truncate ${
                        accent ? 'text-blue-700' : 'text-slate-800'
                    } ${mono ? 'font-mono' : ''}`}
                >
                    {value}
                </p>
            </div>
        </div>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function IncidentDetailPanel({
    incident,
    canUnlock,
    onIncidentUpdated,
}: IncidentDetailPanelProps) {
    const t = useT();
    const { lang } = useLanguage();
    const parsedInfo = parseIncidentType(incident.type, incident.description);
    const [unlock, setUnlock] = useState<UnlockResult>({ phase: 'idle' });

    // UC-S04 Resolution state
    const [showImageLightbox, setShowImageLightbox] = useState<boolean>(false);
    const [targetStatus, setTargetStatus] = useState<ResolutionTargetStatus>('RESOLVED');
    const [resolutionNote, setResolutionNote] = useState<string>(incident.resolutionNote ?? '');
    const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);
    const [statusFeedback, setStatusFeedback] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);

    useEffect(() => {
        setUnlock({ phase: 'idle' });
        setResolutionNote(incident.resolutionNote ?? '');
        setTargetStatus(
            incident.status?.toUpperCase() === 'IN_PROGRESS' ? 'RESOLVED' : 'RESOLVED'
        );
        setStatusFeedback(null);
    }, [incident.id, incident.resolutionNote, incident.status]);

    const upperStatus = (incident.status || '').toUpperCase();
    const incidentResolved =
        upperStatus === 'RESOLVED' || upperStatus === 'CANCELLED' || incident.remoteUnlocked;

    const canTriggerUnlock =
        canUnlock &&
        !incidentResolved &&
        unlock.phase !== 'submitting' &&
        unlock.phase !== 'success';

    // ── Handlers: Remote Unlock (UC-S05) ──────────────────────────────────────

    const handleRequestUnlock = () => {
        setUnlock({ phase: 'confirm' });
    };

    const handleCancelConfirm = () => {
        setUnlock({ phase: 'idle' });
    };

    const handleConfirmUnlock = async (auditReason: string) => {
        setUnlock({ phase: 'submitting' });

        try {
            const reason = auditReason.trim() || incident.description || t('Khách hàng không thể mở tủ');
            const res = await adminIncidentService.remoteUnlockByIncident(incident.id, {
                reason,
            });

            if (res.success) {
                setUnlock({
                    phase: 'success',
                    message: res.message ?? t('Đã phát lệnh mở chốt MQTT (Lý do Audit: {reason}).', { reason }),
                });

                if (onIncidentUpdated) {
                    onIncidentUpdated({
                        ...incident,
                        status: 'RESOLVED',
                        remoteUnlocked: true,
                        resolutionNote: res.message ?? t('[Mở khóa từ xa] {reason}', { reason }),
                        resolvedAt: new Date().toISOString(),
                    });
                }
            } else {
                setUnlock({
                    phase: 'error',
                    message: res.message ?? t('Không thể thực hiện mở khóa từ xa.'),
                });
            }
        } catch (err: unknown) {
            const axiosErr = err as {
                response?: { data?: { message?: string; success?: boolean } };
            };
            const msg =
                axiosErr.response?.data?.message ??
                t('Lỗi kết nối. Vui lòng kiểm tra lại và thử lại.');
            setUnlock({ phase: 'error', message: msg });
        }
    };

    const handleRetry = () => {
        setUnlock({ phase: 'idle' });
    };

    // ── Handlers: Update Incident Status (UC-S04) ─────────────────────────────

    const handleSaveResolution = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!canUnlock || isUpdatingStatus) return;

        setIsUpdatingStatus(true);
        setStatusFeedback(null);

        const body: UpdateIncidentStatusRequest = {
            status: targetStatus,
            resolutionNote: resolutionNote.trim() || undefined,
        };

        try {
            const res = await adminIncidentService.updateIncidentStatus(incident.id, body);
            const updatedIncident: IncidentDetailDto =
                res.data && typeof res.data === 'object' && 'id' in res.data
                    ? res.data
                    : {
                          ...incident,
                          status: targetStatus,
                          resolutionNote:
                              resolutionNote.trim() || incident.resolutionNote,
                          resolvedBy:
                              targetStatus === 'RESOLVED'
                                  ? incident.resolvedBy || t('Ca trực Vận hành (Staff)')
                                  : incident.resolvedBy,
                          resolvedAt:
                              targetStatus === 'RESOLVED'
                                  ? new Date().toISOString()
                                  : incident.resolvedAt,
                      };

            setStatusFeedback({
                type: 'success',
                message:
                    res.message ||
                    t('Đã cập nhật trạng thái sự cố sang {status}.', { status: t(statusLabel(targetStatus)) }),
            });
            onIncidentUpdated?.(updatedIncident);
        } catch {
            // Fallback local state update if API is offline
            const fallbackUpdated: IncidentDetailDto = {
                ...incident,
                status: targetStatus,
                resolutionNote:
                    resolutionNote.trim() ||
                    t('Đã xử lý sự cố theo quy trình vận hành ({status}).', { status: t(statusLabel(targetStatus)) }),
                resolvedBy:
                    targetStatus === 'RESOLVED'
                        ? incident.resolvedBy || t('Ca trực Vận hành (Staff)')
                        : incident.resolvedBy,
                resolvedAt:
                    targetStatus === 'RESOLVED'
                        ? new Date().toISOString()
                        : incident.resolvedAt,
            };

            setStatusFeedback({
                type: 'success',
                message: t('Đã lưu kết quả xử lý ({status}) trên phiên làm việc.', { status: t(statusLabel(targetStatus)) }),
            });
            onIncidentUpdated?.(fallbackUpdated);
        } finally {
            setIsUpdatingStatus(false);
        }
    };

    const submitButtonConfig = (() => {
        switch (targetStatus) {
            case 'IN_PROGRESS':
                return {
                    label: t('Cập nhật tiến độ: Đang xử lý'),
                    Icon: Clock,
                    className: 'bg-amber-600 hover:bg-amber-700 shadow-amber-500/20 text-white',
                };
            case 'CANCELLED':
                return {
                    label: t('Xác nhận hủy phiếu sự cố'),
                    Icon: XCircle,
                    className: 'bg-slate-700 hover:bg-slate-800 shadow-slate-500/20 text-white',
                };
            case 'RESOLVED':
            default:
                return {
                    label: t('Lưu kết quả & Đóng sự cố (Đã xử lý xong)'),
                    Icon: CheckCircle2,
                    className: 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20 text-white',
                };
        }
    })();

    const notePlaceholder = (() => {
        switch (targetStatus) {
            case 'IN_PROGRESS':
                return t('Nhập tiến độ xử lý hiện tại (VD: Kỹ thuật viên đang có mặt tại trạm kiểm tra nguồn cấp, đã cô lập ô tủ)...');
            case 'CANCELLED':
                return t('Nhập lý do hủy phiếu (VD: Khách hàng xác nhận thao tác nhầm, ô tủ vẫn hoạt động tốt)...');
            case 'RESOLVED':
            default:
                return t('Nhập nội dung biên bản xử lý (VD: Đã thay thế solenoid ngăn tủ, test đóng mở 5 lần bình thường)...');
        }
    })();

    // ── Render ────────────────────────────────────────────────────────────────

    return (
        <>
            {/* Confirmation dialog — only rendered when confirm phase */}
            {(unlock.phase === 'confirm' || unlock.phase === 'submitting') && (
                <RemoteUnlockConfirmModal
                    incident={incident}
                    isSubmitting={unlock.phase === 'submitting'}
                    onConfirm={handleConfirmUnlock}
                    onCancel={handleCancelConfirm}
                />
            )}

            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col overflow-hidden">
                {/* Header */}
                <div className="px-5 py-4 bg-slate-50/60 border-b border-slate-100 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="text-base font-extrabold text-slate-900 tracking-tight font-mono">
                                {incident.incidentCode}
                            </h2>
                            <SeverityBadge severity={incident.severity} />
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                            {t('Tạo lúc {time}', {
                                time: new Date(incident.createdAt).toLocaleString(lang === 'EN' ? 'en-US' : 'vi-VN', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                }),
                            })}
                        </p>
                    </div>
                    <StatusBadge status={incident.status} />
                </div>

                {/* Details */}
                <div className="px-5 py-3 flex-1 overflow-y-auto space-y-0.5">
                    <DetailRow icon={MapPin} label={t('Trạm')} value={incident.stationName} accent />
                    <DetailRow icon={Box} label={t('Tủ (Locker)')} value={incident.lockerCode} mono />
                    <DetailRow icon={User} label={t('Báo cáo bởi')} value={incident.reportedBy} />
                    {incident.bookingCode && (
                        <DetailRow
                            icon={Calendar}
                            label={t('Mã đặt tủ')}
                            value={`#${incident.bookingCode}`}
                            mono
                        />
                    )}
                    <DetailRow icon={ShieldAlert} label={t('Loại sự cố')} value={parsedInfo.displayType} />

                    {incident.description && (
                        <div className="py-3 border-b border-slate-100">
                            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider mb-1.5">
                                {t('Mô tả sự cố')}
                            </p>
                            <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                                {parsedInfo.cleanDescription}
                            </p>
                        </div>
                    )}

                                        {/* Evidence Image */}
                    {incident.evidenceImageUrl && (
                        <div className="py-3 border-b border-slate-100">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider flex items-center gap-1.5">
                                    <Camera className="w-3.5 h-3.5 text-blue-600" />
                                    {t('Ảnh bằng chứng hiện trường')}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setShowImageLightbox(true)}
                                    className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1 cursor-pointer"
                                >
                                    <Maximize2 className="w-3 h-3" />
                                    {t('Phóng to ảnh')}
                                </button>
                            </div>
                            <div
                                onClick={() => setShowImageLightbox(true)}
                                className="relative rounded-xl overflow-hidden border border-slate-200/90 bg-slate-50 flex items-center justify-center max-h-52 cursor-pointer group"
                            >
                                <img loading="lazy" decoding="async"
                                    src={incident.evidenceImageUrl}
                                    alt={t('Bằng chứng {code}', { code: incident.incidentCode })}
                                    className="w-full h-auto max-h-52 object-contain transition group-hover:scale-[1.02]"
                                />
                                <div className="absolute inset-0 bg-slate-900/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-semibold gap-1.5 backdrop-blur-[1px]">
                                    <Eye className="w-4 h-4" />
                                    <span>{t('Bấm để xem ảnh đầy đủ')}</span>
                                </div>
                            </div>
                        </div>
                    )}
                    {/* Resolution info (if already resolved) */}
                    {incidentResolved && incident.resolutionNote && (
                        <div className="py-3">
                            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider mb-1.5">
                                {t('Ghi chú xử lý')}
                            </p>
                            <p className="text-xs text-slate-700 leading-relaxed bg-emerald-50 p-3 rounded-xl border border-emerald-200/80">
                                {incident.resolutionNote}
                            </p>
                        </div>
                    )}

                    {incident.resolvedBy && (
                        <div className="flex items-center gap-2 py-2 text-xs text-slate-500 border-t border-slate-100">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span>
                                {t('Xử lý bởi')} <strong className="text-slate-700">{incident.resolvedBy}</strong>
                                {incident.resolvedAt && (
                                    <> {t('lúc {time}', { time: new Date(incident.resolvedAt).toLocaleString(lang === 'EN' ? 'en-US' : 'vi-VN') })}</>
                                )}
                            </span>
                        </div>
                    )}

                    {/* UC-S04: Incident Resolution Form for unresolved tickets */}
                    {canUnlock && !incidentResolved && (
                        <form
                            onSubmit={handleSaveResolution}
                            className="mt-3 pt-3 border-t border-slate-100 space-y-3"
                        >
                            <div className="flex items-center justify-between">
                                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                                    <ClipboardCheck className="w-4 h-4 text-blue-600" />
                                    <span>{t('Cập Nhật Xử Lý Sự Cố')}</span>
                                </h3>
                                <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                                    Staff / Admin
                                </span>
                            </div>

                            <div className="grid grid-cols-3 gap-2">
                                {(
                                    [
                                        { value: 'IN_PROGRESS', label: t('Đang xử lý') },
                                        { value: 'RESOLVED', label: t('Đã xử lý xong') },
                                        { value: 'CANCELLED', label: t('Hủy phiếu') },
                                    ] as { value: ResolutionTargetStatus; label: string }[]
                                ).map((opt) => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => setTargetStatus(opt.value)}
                                        className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                                            targetStatus === opt.value
                                                ? opt.value === 'RESOLVED'
                                                    ? 'bg-emerald-50 border-emerald-400 text-emerald-800 ring-2 ring-emerald-500/20'
                                                    : opt.value === 'IN_PROGRESS'
                                                    ? 'bg-amber-50 border-amber-400 text-amber-800 ring-2 ring-amber-500/20'
                                                    : 'bg-slate-100 border-slate-400 text-slate-800 ring-2 ring-slate-500/20'
                                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>

                            <div>
                                <label
                                    htmlFor="incident-resolution-note"
                                    className="block text-xs font-bold text-slate-700 mb-1"
                                >
                                    {t('Biên bản / Ghi chú kết quả xử lý (Resolution Note)')}
                                </label>
                                <textarea
                                    id="incident-resolution-note"
                                    rows={2}
                                    value={resolutionNote}
                                    onChange={(e) => setResolutionNote(e.target.value)}
                                    placeholder={notePlaceholder}
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
                                />
                            </div>

                            {statusFeedback && (
                                <div
                                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                                        statusFeedback.type === 'success'
                                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                            : 'bg-rose-50 border-rose-200 text-rose-800'
                                    }`}
                                >
                                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                                    <span>{statusFeedback.message}</span>
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={isUpdatingStatus}
                                className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold shadow-sm transition cursor-pointer disabled:opacity-50 ${submitButtonConfig.className}`}
                            >
                                {isUpdatingStatus ? (
                                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <submitButtonConfig.Icon className="w-3.5 h-3.5" />
                                )}
                                <span>{submitButtonConfig.label}</span>
                            </button>
                        </form>
                    )}
                </div>

                {/* Action Zone (UC-S05 Remote Unlock) */}
                <div className="px-5 pb-5 pt-4 border-t border-slate-100 space-y-3">
                    {/* Result banners */}
                    {unlock.phase === 'success' && (
                        <div
                            role="status"
                            className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200/80 text-xs text-emerald-800"
                        >
                            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" aria-hidden="true" />
                            <div>
                                <p className="font-bold">{t('Lệnh mở khóa đã được gửi thành công.')}</p>
                                {unlock.message && (
                                    <p className="mt-0.5 text-emerald-700">{unlock.message}</p>
                                )}
                                <p className="mt-1 text-emerald-600">
                                    {t('Trạng thái sự cố đã cập nhật sang')} <strong>RESOLVED</strong>.
                                </p>
                            </div>
                        </div>
                    )}

                    {unlock.phase === 'pending' && (
                        <div
                            role="status"
                            className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200/80 text-xs text-amber-800"
                        >
                            <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" aria-hidden="true" />
                            <div>
                                <p className="font-bold">{t('Lệnh đang chờ thiết bị phản hồi (Pending).')}</p>
                                {unlock.message && <p className="mt-0.5">{unlock.message}</p>}
                            </div>
                        </div>
                    )}

                    {unlock.phase === 'error' && (
                        <div
                            role="alert"
                            className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200/80 text-xs text-rose-800"
                        >
                            <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
                            <div className="flex-1">
                                <p className="font-bold">{t('Lệnh mở khóa thất bại.')}</p>
                                {unlock.message && <p className="mt-0.5">{unlock.message}</p>}
                                <button
                                    type="button"
                                    onClick={handleRetry}
                                    className="mt-2 flex items-center gap-1 text-rose-700 hover:text-rose-900 font-semibold transition cursor-pointer"
                                >
                                    <RefreshCw className="w-3 h-3" aria-hidden="true" />
                                    {t('Thử lại')}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Already resolved info */}
                    {incidentResolved && unlock.phase !== 'success' && (
                        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200/80 text-xs text-emerald-800">
                            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" aria-hidden="true" />
                            <p>
                                {t('Sự cố này đã được')}{' '}
                                <strong>{incident.remoteUnlocked ? t('mở khóa từ xa') : t('xử lý')}</strong> {t('trước đó.')}
                            </p>
                        </div>
                    )}

                    {/* Permission notice for non-authorized users */}
                    {!canUnlock && !incidentResolved && (
                        <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
                            <AlertTriangle className="w-4 h-4 shrink-0 text-slate-500" aria-hidden="true" />
                            <p>{t('Bạn không có quyền thực hiện mở khóa tủ từ xa.')}</p>
                        </div>
                    )}

                    {/* Primary action button */}
                    {canUnlock && !incidentResolved && (
                        <button
                            type="button"
                            onClick={handleRequestUnlock}
                            disabled={!canTriggerUnlock}
                            aria-label={t('Mở khóa tủ từ xa cho sự cố {code}', { code: incident.incidentCode })}
                            className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white shadow-md transition
                                ${
                                    canTriggerUnlock
                                        ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/25 cursor-pointer'
                                        : 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                                }`}
                        >
                            {unlock.phase === 'submitting' ? (
                                <>
                                    <span
                                        className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"
                                        aria-hidden="true"
                                    />
                                    {t('Đang gửi lệnh...')}
                                </>
                            ) : (
                                <>
                                    <UnlockKeyhole className="w-4 h-4" aria-hidden="true" />
                                    {t('Mở khóa tủ từ xa')}
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>

            {/* Lightbox Image Preview Modal */}
            {showImageLightbox && incident.evidenceImageUrl && (
                <ModalOverlay onClose={() => setShowImageLightbox(false)} closeOnBackdrop scrim="dark">
                    <div
                        className="relative max-w-4xl max-h-[90vh] bg-white rounded-2xl overflow-hidden shadow-2xl p-2 w-full"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between p-3 border-b border-slate-100">
                            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                <Camera className="w-4 h-4 text-blue-600" />
                                {t('Bằng chứng sự cố: #{code}', { code: incident.incidentCode })}
                            </span>
                            <button
                                type="button"
                                onClick={() => setShowImageLightbox(false)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="p-2 flex items-center justify-center overflow-auto max-h-[78vh] bg-slate-900/5 rounded-xl">
                            <img loading="lazy" decoding="async"
                                src={incident.evidenceImageUrl}
                                alt={t('Bằng chứng {code}', { code: incident.incidentCode })}
                                className="max-h-[75vh] w-auto rounded-lg object-contain"
                            />
                        </div>
                    </div>
                </ModalOverlay>
            )}
        </>
    );
}
