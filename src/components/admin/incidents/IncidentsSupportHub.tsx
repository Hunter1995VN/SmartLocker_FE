import { useCallback, useState } from 'react';
import { PackageSearch, Plus, RefreshCw, ShieldAlert, Star } from 'lucide-react';
import EmergencyIncidentListView from './EmergencyIncidentListView';
import LostItemQueue from './LostItemQueue';
import StationRatingSummary from './StationRatingSummary';
import { useT } from '../../../i18n';

type SupportTab = 'incidents' | 'lost-items' | 'ratings';

interface IncidentsSupportHubProps {
    userRole: string;
    onOpenCountChange?: (count: number) => void;
    onIncidentsChanged?: () => void;
}

export default function IncidentsSupportHub({
    userRole,
    onOpenCountChange,
    onIncidentsChanged,
}: IncidentsSupportHubProps) {
    const t = useT();
    const canUnlock =
        userRole.toLowerCase() === 'admin' || userRole.toLowerCase() === 'staff';

    const [activeTab, setActiveTab] = useState<SupportTab>('incidents');
    const [openIncidentsCount, setOpenIncidentsCount] = useState<number | null>(null);
    const [openLostItemsCount, setOpenLostItemsCount] = useState<number | null>(null);
    const [ratingsSummary, setRatingsSummary] = useState<{
        average: number;
        total: number;
        stationCount: number;
    } | null>(null);

    const [incidentsReloadKey, setIncidentsReloadKey] = useState(0);
    const [isCreateIncidentOpen, setIsCreateIncidentOpen] = useState(false);
    const [refreshSignals, setRefreshSignals] = useState<Record<SupportTab, number>>({
        incidents: 0,
        'lost-items': 0,
        ratings: 0,
    });
    const [refreshingMap, setRefreshingMap] = useState<Record<SupportTab, boolean>>({
        incidents: false,
        'lost-items': false,
        ratings: false,
    });

    const handleIncidentsOpenCount = useCallback(
        (count: number) => {
            setOpenIncidentsCount(count);
            onOpenCountChange?.(count);
        },
        [onOpenCountChange]
    );

    const setTabRefreshing = useCallback((tab: SupportTab, refreshing: boolean) => {
        setRefreshingMap((prev) =>
            prev[tab] === refreshing ? prev : { ...prev, [tab]: refreshing }
        );
    }, []);

    const handleActiveRefresh = () => {
        setRefreshSignals((prev) => ({
            ...prev,
            [activeTab]: prev[activeTab] + 1,
        }));
    };

    const isRefreshing = refreshingMap[activeTab];

    return (
        <div className="space-y-4">
            {/* Unified Clean Hub Header & Sub-tabs */}
            <div className="bg-surface-container-lowest border border-outline-soft rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                        <span className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center shrink-0">
                            <ShieldAlert className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                            <h1 className="text-lg font-extrabold text-on-surface tracking-tight">
                                {t('Sự cố & Hỗ trợ vận hành')}
                            </h1>
                            <p className="text-xs text-on-surface-muted mt-0.5">
                                {t('Xử lý sự cố tủ khẩn cấp, mở khóa từ xa có ghi vết an ninh, kiểm tra đồ thất lạc và theo dõi chất lượng trạm.')}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap shrink-0">
                        {canUnlock && (
                            <button
                                type="button"
                                onClick={() => {
                                    setActiveTab('incidents');
                                    setIsCreateIncidentOpen(true);
                                }}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm shadow-rose-500/20 transition cursor-pointer shrink-0"
                            >
                                <Plus className="w-4 h-4" aria-hidden="true" />
                                <span>{t('Báo cáo sự cố mới')}</span>
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleActiveRefresh}
                            disabled={isRefreshing}
                            aria-label={t('Làm mới dữ liệu mục đang chọn')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface text-xs font-semibold transition disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed shrink-0"
                        >
                            <RefreshCw
                                className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin motion-reduce:animate-none' : ''}`}
                                aria-hidden="true"
                            />
                            <span>{t('Làm mới')}</span>
                        </button>
                    </div>
                </div>

                {/* Segmented Sub-navigation */}
                <div
                    role="tablist"
                    aria-label={t('Phân khu Sự cố và Hỗ trợ')}
                    className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-surface-container-low dark:bg-slate-800/80 border border-outline-soft w-full sm:w-fit"
                >
                    <button
                        id="support-tab-incidents"
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'incidents'}
                        aria-controls="support-panel-incidents"
                        onClick={() => setActiveTab('incidents')}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                            activeTab === 'incidents'
                                ? 'bg-surface-container-lowest dark:bg-slate-700 text-primary dark:text-white shadow-xs ring-1 ring-outline-soft/80 dark:ring-slate-600'
                                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-lowest/60 dark:hover:bg-slate-700/50'
                        }`}
                    >
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{t('Cứu hộ & Sự cố')}</span>
                        {openIncidentsCount !== null && openIncidentsCount > 0 && (
                            <span
                                className={`px-1.5 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                                    activeTab === 'incidents'
                                        ? 'bg-rose-50 text-rose-700 border border-rose-200/80'
                                        : 'bg-rose-50 text-rose-600 border border-rose-200/70'
                                }`}
                            >
                                {openIncidentsCount}
                            </span>
                        )}
                    </button>

                    <button
                        id="support-tab-lost-items"
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'lost-items'}
                        aria-controls="support-panel-lost-items"
                        onClick={() => setActiveTab('lost-items')}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                            activeTab === 'lost-items'
                                ? 'bg-surface-container-lowest dark:bg-slate-700 text-primary dark:text-white shadow-xs ring-1 ring-outline-soft/80 dark:ring-slate-600'
                                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-lowest/60 dark:hover:bg-slate-700/50'
                        }`}
                    >
                        <PackageSearch className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{t('Tìm đồ thất lạc')}</span>
                        {openLostItemsCount !== null && openLostItemsCount > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full text-xs font-bold tabular-nums bg-amber-50 text-amber-700 border border-amber-200/80">
                                {openLostItemsCount}
                            </span>
                        )}
                    </button>

                    <button
                        id="support-tab-ratings"
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'ratings'}
                        aria-controls="support-panel-ratings"
                        onClick={() => setActiveTab('ratings')}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                            activeTab === 'ratings'
                                ? 'bg-surface-container-lowest dark:bg-slate-700 text-primary dark:text-white shadow-xs ring-1 ring-outline-soft/80 dark:ring-slate-600'
                                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-lowest/60 dark:hover:bg-slate-700/50'
                        }`}
                    >
                        <Star className="w-3.5 h-3.5 shrink-0 text-amber-500" aria-hidden="true" />
                        <span>{t('Đánh giá trạm')}</span>
                        {ratingsSummary && ratingsSummary.total > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full text-xs font-bold tabular-nums bg-amber-50 text-amber-700 border border-amber-200/80">
                                {ratingsSummary.average.toFixed(1)} ★
                            </span>
                        )}
                    </button>
                </div>
            </div>

            {/* Tab Panels */}
            <div
                id="support-panel-incidents"
                role="tabpanel"
                aria-labelledby="support-tab-incidents"
                hidden={activeTab !== 'incidents'}
                className={activeTab === 'incidents' ? 'block' : 'hidden'}
            >
                <EmergencyIncidentListView
                    key={incidentsReloadKey}
                    userRole={userRole}
                    embedded
                    createModalOpen={isCreateIncidentOpen}
                    onCreateModalOpenChange={setIsCreateIncidentOpen}
                    externalRefreshSignal={refreshSignals.incidents}
                    onRefreshingChange={(r) => setTabRefreshing('incidents', r)}
                    onOpenCountChange={handleIncidentsOpenCount}
                    onIncidentsChanged={onIncidentsChanged}
                />
            </div>

            <div
                id="support-panel-lost-items"
                role="tabpanel"
                aria-labelledby="support-tab-lost-items"
                hidden={activeTab !== 'lost-items'}
                className={activeTab === 'lost-items' ? 'block' : 'hidden'}
            >
                <LostItemQueue
                    embedded
                    canUnlock={canUnlock}
                    externalRefreshSignal={refreshSignals['lost-items']}
                    onRefreshingChange={(r) => setTabRefreshing('lost-items', r)}
                    onOpenCountChange={setOpenLostItemsCount}
                    onChanged={() => {
                        setIncidentsReloadKey((k) => k + 1);
                        onIncidentsChanged?.();
                    }}
                />
            </div>

            <div
                id="support-panel-ratings"
                role="tabpanel"
                aria-labelledby="support-tab-ratings"
                hidden={activeTab !== 'ratings'}
                className={activeTab === 'ratings' ? 'block' : 'hidden'}
            >
                <StationRatingSummary
                    embedded
                    externalRefreshSignal={refreshSignals.ratings}
                    onRefreshingChange={(r) => setTabRefreshing('ratings', r)}
                    onSummaryLoaded={setRatingsSummary}
                />
            </div>
        </div>
    );
}
