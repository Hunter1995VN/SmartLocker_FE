import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { useLanguage, useT } from '../../i18n';

export interface CountryCode {
    iso: string;
    name: string;
    nameVi: string;
    dialCode: string;
    placeholder: string;
    minDigits: number;
    maxDigits: number;
}

export const COUNTRY_CODES: CountryCode[] = [
    { iso: 'VN', name: 'Vietnam', nameVi: 'Việt Nam', dialCode: '+84', placeholder: '901 234 567', minDigits: 9, maxDigits: 9 },
    { iso: 'US', name: 'United States', nameVi: 'Hoa Kỳ', dialCode: '+1', placeholder: '202 555 0123', minDigits: 10, maxDigits: 10 },
    { iso: 'CA', name: 'Canada', nameVi: 'Canada', dialCode: '+1', placeholder: '416 555 0123', minDigits: 10, maxDigits: 10 },
    { iso: 'KR', name: 'South Korea', nameVi: 'Hàn Quốc', dialCode: '+82', placeholder: '10 1234 5678', minDigits: 9, maxDigits: 11 },
    { iso: 'JP', name: 'Japan', nameVi: 'Nhật Bản', dialCode: '+81', placeholder: '90 1234 5678', minDigits: 9, maxDigits: 11 },
    { iso: 'CN', name: 'China', nameVi: 'Trung Quốc', dialCode: '+86', placeholder: '138 0013 8000', minDigits: 10, maxDigits: 11 },
    { iso: 'TW', name: 'Taiwan', nameVi: 'Đài Loan', dialCode: '+886', placeholder: '912 345 678', minDigits: 9, maxDigits: 10 },
    { iso: 'HK', name: 'Hong Kong', nameVi: 'Hồng Kông', dialCode: '+852', placeholder: '5123 4567', minDigits: 8, maxDigits: 8 },
    { iso: 'SG', name: 'Singapore', nameVi: 'Singapore', dialCode: '+65', placeholder: '8123 4567', minDigits: 8, maxDigits: 8 },
    { iso: 'TH', name: 'Thailand', nameVi: 'Thái Lan', dialCode: '+66', placeholder: '81 234 5678', minDigits: 9, maxDigits: 10 },
    { iso: 'MY', name: 'Malaysia', nameVi: 'Malaysia', dialCode: '+60', placeholder: '12 345 6789', minDigits: 9, maxDigits: 10 },
    { iso: 'ID', name: 'Indonesia', nameVi: 'Indonesia', dialCode: '+62', placeholder: '812 3456 7890', minDigits: 9, maxDigits: 12 },
    { iso: 'PH', name: 'Philippines', nameVi: 'Philippines', dialCode: '+63', placeholder: '917 123 4567', minDigits: 10, maxDigits: 10 },
    { iso: 'KH', name: 'Cambodia', nameVi: 'Campuchia', dialCode: '+855', placeholder: '12 345 678', minDigits: 8, maxDigits: 9 },
    { iso: 'LA', name: 'Laos', nameVi: 'Lào', dialCode: '+856', placeholder: '20 1234 5678', minDigits: 8, maxDigits: 10 },
    { iso: 'MM', name: 'Myanmar', nameVi: 'Myanmar', dialCode: '+95', placeholder: '9 1234 5678', minDigits: 8, maxDigits: 10 },
    { iso: 'AU', name: 'Australia', nameVi: 'Úc', dialCode: '+61', placeholder: '412 345 678', minDigits: 9, maxDigits: 9 },
    { iso: 'NZ', name: 'New Zealand', nameVi: 'New Zealand', dialCode: '+64', placeholder: '21 123 4567', minDigits: 8, maxDigits: 10 },
    { iso: 'GB', name: 'United Kingdom', nameVi: 'Anh', dialCode: '+44', placeholder: '7400 123456', minDigits: 9, maxDigits: 10 },
    { iso: 'FR', name: 'France', nameVi: 'Pháp', dialCode: '+33', placeholder: '6 12 34 56 78', minDigits: 9, maxDigits: 9 },
    { iso: 'DE', name: 'Germany', nameVi: 'Đức', dialCode: '+49', placeholder: '151 23456789', minDigits: 9, maxDigits: 12 },
    { iso: 'IT', name: 'Italy', nameVi: 'Ý', dialCode: '+39', placeholder: '312 345 6789', minDigits: 9, maxDigits: 11 },
    { iso: 'ES', name: 'Spain', nameVi: 'Tây Ban Nha', dialCode: '+34', placeholder: '612 345 678', minDigits: 9, maxDigits: 9 },
    { iso: 'NL', name: 'Netherlands', nameVi: 'Hà Lan', dialCode: '+31', placeholder: '6 12345678', minDigits: 9, maxDigits: 9 },
    { iso: 'CH', name: 'Switzerland', nameVi: 'Thụy Sĩ', dialCode: '+41', placeholder: '78 123 45 67', minDigits: 9, maxDigits: 9 },
    { iso: 'SE', name: 'Sweden', nameVi: 'Thụy Điển', dialCode: '+46', placeholder: '70 123 45 67', minDigits: 7, maxDigits: 10 },
    { iso: 'PL', name: 'Poland', nameVi: 'Ba Lan', dialCode: '+48', placeholder: '512 345 678', minDigits: 9, maxDigits: 9 },
    { iso: 'RU', name: 'Russia', nameVi: 'Nga', dialCode: '+7', placeholder: '912 345 67 89', minDigits: 10, maxDigits: 10 },
    { iso: 'IN', name: 'India', nameVi: 'Ấn Độ', dialCode: '+91', placeholder: '98765 43210', minDigits: 10, maxDigits: 10 },
    { iso: 'AE', name: 'United Arab Emirates', nameVi: 'UAE', dialCode: '+971', placeholder: '50 123 4567', minDigits: 9, maxDigits: 9 },
    { iso: 'TR', name: 'Turkey', nameVi: 'Thổ Nhĩ Kỳ', dialCode: '+90', placeholder: '501 234 5678', minDigits: 10, maxDigits: 10 },
    { iso: 'BR', name: 'Brazil', nameVi: 'Brazil', dialCode: '+55', placeholder: '11 91234 5678', minDigits: 10, maxDigits: 11 },
    { iso: 'MX', name: 'Mexico', nameVi: 'Mexico', dialCode: '+52', placeholder: '55 1234 5678', minDigits: 10, maxDigits: 10 },
    { iso: 'ZA', name: 'South Africa', nameVi: 'Nam Phi', dialCode: '+27', placeholder: '71 123 4567', minDigits: 9, maxDigits: 9 },
];

export const DEFAULT_COUNTRY = COUNTRY_CODES[0];

export type PhoneValidationReason = 'empty' | 'vn_prefix' | 'vn_length' | 'intl_length';

/**
 * Số chữ số tối đa cho phép nhập vào ô SĐT theo mã quốc gia.
 * - Việt Nam (+84): tối đa 10 số nếu gõ kèm số 0 đầu (0xxxxxxxxx), hoặc 9 số nếu không gõ số 0 đầu (xxxxxxxxx).
 * - Quốc gia khác: tối đa maxDigits (hoặc maxDigits + 1 nếu gõ số 0 trunk đầu, trừ Ý +39).
 */
export function getPhoneMaxInputLength(country: CountryCode, rawDigits: string): number {
    if (country.dialCode === '+84') {
        return rawDigits.startsWith('0') ? 10 : 9;
    }
    return country.iso !== 'IT' && rawDigits.startsWith('0')
        ? country.maxDigits + 1
        : country.maxDigits;
}

/**
 * Chuẩn hóa và kiểm tra số điện thoại theo đầu số quốc gia đã chọn.
 * - Việt Nam (+84): chuẩn hóa về dạng nội địa 0xxxxxxxxx (đúng 10 số, đầu số 03/05/07/08/09).
 * - Quốc gia khác: chuẩn hóa về chuẩn quốc tế E.164 (+<dialCode><nationalNumber>).
 */
export function normalizePhoneForSubmit(
    country: CountryCode,
    rawInput: string,
): { valid: boolean; normalized: string; reason?: PhoneValidationReason } {
    const digits = rawInput.replace(/\D/g, '');
    if (!digits) return { valid: false, normalized: '', reason: 'empty' };

    if (country.dialCode === '+84') {
        const normalized = digits.startsWith('0') ? digits : `0${digits}`;
        if (normalized.length >= 2 && !/^0[35789]/.test(normalized)) {
            return { valid: false, normalized, reason: 'vn_prefix' };
        }
        if (!/^0[35789]\d{8}$/.test(normalized)) {
            return { valid: false, normalized, reason: 'vn_length' };
        }
        return { valid: true, normalized };
    }

    const national = country.iso !== 'IT' && digits.startsWith('0') ? digits.slice(1) : digits;
    const dialDigits = country.dialCode.replace(/\D/g, '');
    const totalDigits = dialDigits.length + national.length;
    const valid =
        national.length >= country.minDigits &&
        national.length <= country.maxDigits &&
        totalDigits >= 7 &&
        totalDigits <= 15;

    return {
        valid,
        normalized: `${country.dialCode}${national}`,
        reason: valid ? undefined : 'intl_length',
    };
}

interface CountryCodeSelectorProps {
    value: CountryCode;
    onChange: (country: CountryCode) => void;
    disabled?: boolean;
}

export default function CountryCodeSelector({ value, onChange, disabled }: CountryCodeSelectorProps) {
    const t = useT();
    const { lang } = useLanguage();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const containerRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!open) return;
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        requestAnimationFrame(() => searchInputRef.current?.focus());
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return COUNTRY_CODES;
        return COUNTRY_CODES.filter(
            (c) =>
                c.name.toLowerCase().includes(q) ||
                c.nameVi.toLowerCase().includes(q) ||
                c.iso.toLowerCase().includes(q) ||
                c.dialCode.includes(q) ||
                c.dialCode.replace('+', '').includes(q),
        );
    }, [query]);

    return (
        <div ref={containerRef} className="relative h-full shrink-0">
            <button
                type="button"
                disabled={disabled}
                onClick={() => {
                    setOpen((prev) => !prev);
                    setQuery('');
                }}
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-label={t('Chọn mã quốc gia')}
                title={`${lang === 'EN' ? value.name : value.nameVi} (${value.dialCode})`}
                className="h-full pl-3 pr-2 flex items-center gap-1 text-xs font-bold text-gray-700 hover:text-blue-600 border-r border-gray-200 transition-colors focus:outline-none disabled:opacity-50 cursor-pointer"
            >
                <span className="text-[11px] font-semibold text-gray-400">{value.iso}</span>
                <span>{value.dialCode}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>

            {open && (
                <div
                    role="listbox"
                    aria-label={t('Danh sách mã quốc gia')}
                    className="absolute left-0 sm:left-auto sm:right-0 top-[calc(100%+6px)] z-50 w-64 rounded-xl bg-white border border-gray-200 shadow-lg overflow-hidden"
                >
                    <div className="p-2 border-b border-gray-100">
                        <div className="relative">
                            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                ref={searchInputRef}
                                type="text"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder={t('Tìm quốc gia hoặc mã vùng...')}
                                className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-gray-50 border border-gray-200 text-xs text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:bg-white outline-none"
                            />
                        </div>
                    </div>

                    <ul className="max-h-56 overflow-y-auto py-1">
                        {filtered.length === 0 ? (
                            <li className="px-3 py-4 text-center text-xs text-gray-400">
                                {t('Không tìm thấy quốc gia')}
                            </li>
                        ) : (
                            filtered.map((c) => {
                                const isSelected = c.iso === value.iso;
                                return (
                                    <li key={c.iso}>
                                        <button
                                            type="button"
                                            role="option"
                                            aria-selected={isSelected}
                                            onClick={() => {
                                                onChange(c);
                                                setOpen(false);
                                                setQuery('');
                                            }}
                                            className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer ${
                                                isSelected
                                                    ? 'bg-blue-50 text-blue-700 font-semibold'
                                                    : 'text-gray-700 hover:bg-gray-50'
                                            }`}
                                        >
                                            <span className="flex items-center gap-2 min-w-0">
                                                <span className="inline-block w-6 text-[11px] font-bold text-gray-400 shrink-0">
                                                    {c.iso}
                                                </span>
                                                <span className="truncate">
                                                    {lang === 'EN' ? c.name : c.nameVi}
                                                </span>
                                            </span>
                                            <span className="flex items-center gap-1.5 shrink-0">
                                                <span className="font-mono text-gray-500">{c.dialCode}</span>
                                                {isSelected && <Check className="w-3.5 h-3.5 text-blue-600" />}
                                            </span>
                                        </button>
                                    </li>
                                );
                            })
                        )}
                    </ul>
                </div>
            )}
        </div>
    );
}
