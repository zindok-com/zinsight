import { prisma } from '@/lib/db';
import { authRateLimit } from '@/lib/auth-rate-limit';
import { clientIpFromHeaders, MINUTE } from '@/lib/rate-limit';
import { matchTOTPStep } from '@/lib/totp';

// OTP 6자리 무차별 대입 방지: 5분에 IP별·계정별 각 5회 (로그인·OTP 변경·관리자 추가·기기 등록 합산)
const OTP_LIMIT = 5;
const OTP_WINDOW_MS = 5 * MINUTE;

export type OtpResult = { ok: true } | { ok: false; status: number; error: string };

async function otpAttemptAllowed(adminId: number, headers: Headers): Promise<boolean> {
    const [ip, user] = await Promise.all([
        authRateLimit(`otp-ip:${clientIpFromHeaders(headers)}`, OTP_LIMIT, OTP_WINDOW_MS),
        authRateLimit(`otp-user:${adminId}`, OTP_LIMIT, OTP_WINDOW_MS),
    ]);
    return ip && user;
}

/** 관리자 OTP 확인. 한 번 쓴 코드는 다시 쓸 수 없음 (엿본 코드 재사용 방지) */
export async function consumeAdminOtp(
    admin: { id: number; two_factor_secret: string | null },
    code: unknown,
    headers: Headers
): Promise<OtpResult> {
    if (!(await otpAttemptAllowed(admin.id, headers))) {
        return { ok: false, status: 429, error: '인증 시도가 너무 많습니다. 5분 후 다시 시도해 주세요.' };
    }

    const step = admin.two_factor_secret && typeof code === 'string' ? matchTOTPStep(code, admin.two_factor_secret) : null;
    if (step === null) return { ok: false, status: 400, error: 'OTP 코드가 올바르지 않습니다.' };

    const { count } = await prisma.admin.updateMany({
        where: {
            id: admin.id,
            two_factor_secret: admin.two_factor_secret,
            OR: [{ two_factor_last_step: null }, { two_factor_last_step: { lt: step } }],
        },
        data: { two_factor_last_step: step },
    });
    if (count === 0) return { ok: false, status: 400, error: '이미 사용한 OTP 코드입니다. 다음 코드가 나오면 입력해 주세요.' };
    return { ok: true };
}
