/**
 * AD-FE-02: UC-A02 — Operations Dashboard
 * Bảng thống kê tình trạng trạm tủ: Station Fleet Status.
 * Hiển thị danh sách các trạm, sức chứa ô tủ, thanh tỷ lệ lấp đầy, kết nối thiết bị và trạng thái vận hành.
 */
import { useMemo, useState } from 'react';
import { Layers, Download, CheckCircle2, Search, RotateCcw, ArrowUpDown } from 'lucide-react';
import type { StationOccupancyItemDto } from '../../api/adminDashboardService';
import Pagination, { usePagination } from './Pagination';
import { useLanguage, useT } from '../../i18n';

interface StationFleetTableProps {
    stations: StationOccupancyItemDto[];
    isLoading: boolean;
    /** Mở màn hình lưới tủ thời gian thực; không truyền thì ẩn nút thao tác. */
    onInspect?: () => void;
}

const PAGE_SIZE = 10;

type OccupancyLevelFilter = 'ALL' | 'HIGH' | 'MEDIUM' | 'LOW';
type StationSortKey = 'DEFAULT' | 'RATE_DESC' | 'RATE_ASC' | 'NAME_ASC';

function computeRate(st: StationOccupancyItemDto): number {
    return st.occupancyRate ?? (st.totalLockers > 0 ? Math.round((st.occupiedLockers / st.totalLockers) * 100) : 0);
}

export default function StationFleetTable({ stations, isLoading, onInspect }: StationFleetTableProps) {
    const t = useT();
    const { lang } = useLanguage();
    const [searchQuery, setSearchQuery] = useState('');
    const [levelFilter, setLevelFilter] = useState<OccupancyLevelFilter>('ALL');
    const [sortBy, setSortBy] = useState<StationSortKey>('DEFAULT');

    const filteredStations = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const filtered = stations.filter((st) => {
            const matchesQuery =
                !q ||
                (st.stationName || '').toLowerCase().includes(q) ||
                (st.stationId || '').toLowerCase().includes(q);
            if (!matchesQuery) return false;

            const rate = computeRate(st);
            if (levelFilter === 'HIGH') return rate >= 85;
            if (levelFilter === 'MEDIUM') return rate > 50 && rate < 85;
            if (levelFilter === 'LOW') return rate <= 50;
            return true;
        });

        if (sortBy === 'RATE_DESC') {
            return [...filtered].sort((a, b) => computeRate(b) - computeRate(a));
        }
        if (sortBy === 'RATE_ASC') {
            return [...filtered].sort((a, b) => computeRate(a) - computeRate(b));
        }
        if (sortBy === 'NAME_ASC') {
            return [...filtered].sort((a, b) => (a.stationName || '').localeCompare(b.stationName || '', lang === 'EN' ? 'en' : 'vi'));
        }
        return filtered;
    }, [stations, searchQuery, levelFilter, sortBy, lang]);

    const hasActiveFilter = searchQuery.trim() !== '' || levelFilter !== 'ALL' || sortBy !== 'DEFAULT';
    const resetFilters = () => {
        setSearchQuery('');
        setLevelFilter('ALL');
        setSortBy('DEFAULT');
    };

    const { page, setPage, totalPages, pageItems, from, to } = usePagination(filteredStations, PAGE_SIZE);
    return (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs select-none">
            {/* Table Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-200/60">
                            <Layers className="w-4 h-4" />
                        </span>
                        <h2 className="text-sm font-bold text-slate-900 tracking-tight">{t('Tình trạng trạm')}</h2>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-xs border border-slate-200">
                            {hasActiveFilter
                                ? `${filteredStations.length} / ${stations.length} ${t('Trạm')}`
                                : t('{count} Trạm ghi nhận', { count: stations.length })}
                        </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                        {t('Chi tiết tình trạng vận hành, tải ô tủ và kết nối vi điều khiển của từng trạm SmartLocker.')}
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            // Xuất dữ liệu CSV theo danh sách đang lọc
                            const headers = ['Station Name', 'Total Lockers', 'Occupied Lockers', 'Occupancy Rate'];
                            const rows = filteredStations.map((s) => [s.stationName, s.totalLockers, s.occupiedLockers, `${computeRate(s)}%`]);
                            const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
                            const encodedUri = encodeURI(csvContent);
                            const link = document.createElement('a');
                            link.setAttribute('href', encodedUri);
                            link.setAttribute('download', `station_fleet_status_${new Date().toISOString().slice(0, 10)}.csv`);
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
                    >
                        <Download className="w-3.5 h-3.5" />
                        <span>{t('Xuất CSV')}</span>
                    </button>
                </div>
            </div>

            {/* Filter & Sort Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 mb-4 p-3 rounded-xl bg-slate-50/80 border border-slate-200/70">
                <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t('Tìm theo tên trạm hoặc mã trạm...')}
                        aria-label={t('Tìm kiếm trạm tủ')}
                        className="w-full pl-8.5 pr-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200 text-xs">
                        {(
                            [
                                { key: 'ALL', label: 'Tất cả' },
                                { key: 'HIGH', label: 'Gần đầy' },
                                { key: 'MEDIUM', label: 'Khá đông' },
                                { key: 'LOW', label: 'Còn chỗ' },
                            ] as { key: OccupancyLevelFilter; label: string }[]
                        ).map((opt) => (
                            <button
                                key={opt.key}
                                type="button"
                                onClick={() => setLevelFilter(opt.key)}
                                className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                                    levelFilter === opt.key
                                        ? opt.key === 'HIGH'
                                            ? 'bg-rose-600 text-white'
                                            : opt.key === 'MEDIUM'
                                            ? 'bg-blue-600 text-white'
                                            : opt.key === 'LOW'
                                            ? 'bg-emerald-600 text-white'
                                            : 'bg-primary-container text-white'
                                        : 'text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                {t(opt.label)}
                            </button>
                        ))}
                    </div>

                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-600">
                        <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <select
                            aria-label={t('Sắp xếp danh sách trạm')}
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value as StationSortKey)}
                            className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
                        >
                            <option value="DEFAULT">{t('Sắp xếp: Mặc định')}</option>
                            <option value="RATE_DESC">{t('Lấp đầy cao → thấp')}</option>
                            <option value="RATE_ASC">{t('Lấp đầy thấp → cao')}</option>
                            <option value="NAME_ASC">{t('Tên trạm A → Z')}</option>
                        </select>
                    </label>

                    {hasActiveFilter && (
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-600 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50/50 transition cursor-pointer"
                        >
                            <RotateCcw className="w-3 h-3" />
                            <span>{t('Xóa lọc')}</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Table Container */}
            {isLoading ? (
                <div className="py-12 flex flex-col items-center justify-center space-y-2">
                    <div className="w-7 h-7 rounded-full border-2 border-blue-500/20 border-t-blue-500 animate-spin" />
                    <p className="text-xs text-slate-500">{t('Đang tải danh sách trạm...')}</p>
                </div>
            ) : stations.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">{t('Chưa có dữ liệu trạm ghi nhận.')}</div>
            ) : filteredStations.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                    <p className="text-xs font-semibold text-slate-600">{t('Không tìm thấy trạm phù hợp với bộ lọc.')}</p>
                    <button
                        type="button"
                        onClick={resetFilters}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold transition cursor-pointer"
                    >
                        <RotateCcw className="w-3 h-3" />
                        {t('Xóa bộ lọc')}
                    </button>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead>
                            <tr className="border-b border-slate-200/80 text-xs font-bold text-slate-500 uppercase tracking-wider">
                                <th className="py-3 px-3">{t('MÃ & TÊN TRẠM')}</th>
                                <th className="py-3 px-3">{t('SỨC CHỨA Ô TỦ')}</th>
                                <th className="py-3 px-3">{t('MỨC LẤP ĐẦY')}</th>
                                <th className="py-3 px-3 text-right"><span className="sr-only">{t('Thao tác')}</span></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {pageItems.map((st) => {
                                const rate = computeRate(st);
                                const isHighOccupancy = rate >= 85;

                                return (
                                    <tr key={st.stationId} className="hover:bg-slate-50/70 transition">
                                        {/* Station ID & Name */}
                                        <td className="py-3 px-3">
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 font-bold text-xs flex items-center justify-center shrink-0 border border-blue-200/60">
                                                    {st.stationName ? st.stationName.substring(0, 2).toUpperCase() : 'ST'}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-slate-900 leading-tight">{st.stationName}</p>
                                                    <p className="text-xs text-slate-500 font-mono mt-0.5">ID: {st.stationId.slice(0, 8)}...</p>
                                                </div>
                                            </div>
                                        </td>

                                        {/* Bay Capacity Progress */}
                                        <td className="py-3 px-3 min-w-[180px]">
                                            <div className="space-y-1">
                                                <div className="flex justify-between items-center text-xs">
                                                    <span className="font-semibold text-slate-800">
                                                        {st.occupiedLockers} / {st.totalLockers} {t('ngăn')}
                                                    </span>
                                                    <span className={`font-bold ${isHighOccupancy ? 'text-rose-600' : 'text-blue-600'}`}>
                                                        {rate}%
                                                    </span>
                                                </div>
                                                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full transition-all duration-500 ${
                                                            isHighOccupancy ? 'bg-rose-500' : rate > 50 ? 'bg-blue-600' : 'bg-emerald-500'
                                                        }`}
                                                        style={{ width: `${Math.min(100, Math.max(0, rate))}%` }}
                                                    />
                                                </div>
                                            </div>
                                        </td>

                                        {/* Mức lấp đầy thật theo số ô đang dùng */}
                                        <td className="py-3 px-3">
                                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold border ${
                                                isHighOccupancy
                                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                    : rate > 50
                                                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                                                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                            }`}>
                                                <CheckCircle2 className="w-3 h-3" />
                                                <span>{isHighOccupancy ? t('Gần đầy') : rate > 50 ? t('Khá đông') : t('Còn nhiều chỗ')}</span>
                                            </span>
                                        </td>

                                        {/* Action */}
                                        <td className="py-3 px-3 text-right">
                                            {onInspect ? (
                                                <button
                                                    type="button"
                                                    onClick={onInspect}
                                                    className="text-xs font-semibold text-blue-700 hover:text-blue-800 hover:underline cursor-pointer px-2 py-1.5 -my-1.5 rounded-md"
                                                >
                                                    {t('Xem lưới tủ')}
                                                </button>
                                            ) : null}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    <Pagination page={page} totalPages={totalPages} total={filteredStations.length} from={from} to={to} onPageChange={setPage} label="trạm" />
                </div>
            )}
        </div>
    );
}
