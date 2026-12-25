import crypto from 'crypto';

// OWASP 권장 PBKDF2-SHA512 반복 횟수. 저장 형식에 반복 횟수를 함께 기록해 이후 상향도 가능.
const PBKDF2_ITERATIONS = 210_000;
const PREFIX = 'pbkdf2_sha512';
// 초기 버전 형식("salt:hash", 1000회)과의 호환용
const LEGACY_ITERATIONS = 1000;

/** 없는 아이디로 로그인할 때 계산 시간만 맞추는 해시 (어떤 비밀번호와도 일치하지 않음) */
export const DUMMY_PASSWORD_HASH = `${PREFIX}$${PBKDF2_ITERATIONS}$${'0'.repeat(32)}$${'0'.repeat(128)}`;

export const MIN_PASSWORD_LENGTH = 12;

/** 새 비밀번호 규칙. 문제가 있으면 안내 문구, 없으면 null */
export function passwordProblem(password: string, username: string): string | null {
    if (password.length < MIN_PASSWORD_LENGTH) return `비밀번호는 ${MIN_PASSWORD_LENGTH}자 이상 입력해 주세요.`;
    if (password.length > 200) return '비밀번호가 너무 깁니다.';
    if (new Set(password).size < 5) return '같은 글자를 반복하지 않은 비밀번호를 입력해 주세요.';
    if (username && password.toLowerCase().includes(username.toLowerCase())) return '비밀번호에 아이디를 넣을 수 없습니다.';
    return null;
}

function derive(password: string, salt: string, iterations: number): string {
    return crypto.pbkdf2Sync(password, salt, iterations, 64, 'sha512').toString('hex');
}

function safeEqualHex(a: string, b: string): boolean {
    const ab = Buffer.from(a, 'hex');
    const bb = Buffer.from(b, 'hex');
    return ab.length === bb.length && ab.length > 0 && crypto.timingSafeEqual(ab, bb);
}

/**
 * Hashes a password using Node's native PBKDF2 algorithm.
 * Returns a string formatted as "pbkdf2_sha512$iterations$salt$hash".
 */
export function hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    return `${PREFIX}$${PBKDF2_ITERATIONS}$${salt}$${derive(password, salt, PBKDF2_ITERATIONS)}`;
}

/**
 * Verifies a password against a stored hash (current or legacy "salt:hash" format).
 */
export function verifyPassword(password: string, storedHash: string): boolean {
    if (storedHash.startsWith(`${PREFIX}$`)) {
        const [, iter, salt, hash] = storedHash.split('$');
        const iterations = Number(iter);
        if (!salt || !hash || !Number.isInteger(iterations) || iterations <= 0) return false;
        return safeEqualHex(derive(password, salt, iterations), hash);
    }
    const [salt, hash] = storedHash.split(':');
    if (!salt || !hash) return false;
    return safeEqualHex(derive(password, salt, LEGACY_ITERATIONS), hash);
}

/**
 * 저장된 해시가 현재 기준보다 약하면 true. 로그인 성공 직후 재해시해 점진적으로 강화.
 */
export function needsRehash(storedHash: string): boolean {
    if (!storedHash.startsWith(`${PREFIX}$`)) return true;
    return Number(storedHash.split('$')[1]) < PBKDF2_ITERATIONS;
}
