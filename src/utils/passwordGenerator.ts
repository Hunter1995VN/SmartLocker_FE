const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';
const SYMBOLS = '!@#$%^&*';
const ALL_CHARS = UPPERCASE + LOWERCASE + DIGITS + SYMBOLS;

function secureRandomIndex(max: number): number {
    const array = new Uint32Array(1);
    const limit = Math.floor(0xffffffff / max) * max;
    let rand = 0;
    do {
        window.crypto.getRandomValues(array);
        rand = array[0];
    } while (rand >= limit);
    return rand % max;
}

/**
 * Generates a cryptographically secure random password containing at least
 * one uppercase letter, one lowercase letter, one digit, and one symbol.
 */
export function generateStrongPassword(length = 16): string {
    const targetLength = Math.max(length, 8);
    const chars: string[] = [
        UPPERCASE[secureRandomIndex(UPPERCASE.length)],
        LOWERCASE[secureRandomIndex(LOWERCASE.length)],
        DIGITS[secureRandomIndex(DIGITS.length)],
        SYMBOLS[secureRandomIndex(SYMBOLS.length)],
    ];

    for (let i = chars.length; i < targetLength; i++) {
        chars.push(ALL_CHARS[secureRandomIndex(ALL_CHARS.length)]);
    }

    // Fisher-Yates shuffle
    for (let i = chars.length - 1; i > 0; i--) {
        const j = secureRandomIndex(i + 1);
        [chars[i], chars[j]] = [chars[j], chars[i]];
    }

    return chars.join('');
}
