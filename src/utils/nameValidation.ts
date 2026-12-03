export function normalizeFullName(raw: string): string {
    return raw.trim().replace(/\s+/g, ' ');
}

export function validateFullName(raw: string): { isValid: boolean; normalized: string; errorKey?: string } {
    const normalized = normalizeFullName(raw);
    if (!normalized) {
        return { isValid: false, normalized, errorKey: 'Họ và tên không được để trống.' };
    }
    if (normalized.length < 2) {
        return { isValid: false, normalized, errorKey: 'Họ và tên phải có ít nhất 2 ký tự.' };
    }
    if (normalized.length > 100) {
        return { isValid: false, normalized, errorKey: 'Họ và tên không được vượt quá 100 ký tự.' };
    }
    if (!/^[\p{L}\s'-]+$/u.test(normalized) || (normalized.match(/\p{L}/gu)?.length ?? 0) < 2) {
        return {
            isValid: false,
            normalized,
            errorKey: 'Họ và tên chỉ được chứa chữ cái và khoảng trắng, không được chứa số hoặc ký tự đặc biệt.',
        };
    }
    return { isValid: true, normalized };
}
