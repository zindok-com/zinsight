import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { prisma } from './db';
import { signTempToken, verifySessionToken } from './temp-token';
import { isDevMode } from './token-config';

const SESSION_COOKIE = 'auth_token';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

/**
 * 현재 요청의 관리자 세션. 서명·만료에 더해 DB의 session_version까지 비교하므로
 * 계정 삭제, 비밀번호·OTP 변경, '모든 기기에서 로그아웃' 뒤에는 예전 쿠키가 통하지 않습니다.
 * setup: 비밀번호만 통과했고 OTP가 아직 없는 세션 (보안 설정에서 OTP 등록만 가능)
 */
export const getAdminSession = cache(async () => {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    const payload = token ? verifySessionToken(token) : null;
    if (isDevMode() && (!payload || payload.username === 'local-test-admin')) {
        // 개발 모드의 테스트 세션은 첫 관리자로 대신함
        const admin = await prisma.admin.findFirst({ orderBy: { id: 'asc' } });
        return admin ? { admin, setup: false } : null;
    }
    if (!payload) return null;
    const admin = await prisma.admin.findUnique({ where: { username: payload.username } });
    // id까지 비교: 지운 아이디를 같은 이름으로 다시 만들어도 예전 쿠키는 거부
    if (!admin || payload.aid !== admin.id || payload.sv !== admin.session_version) return null;
    return { admin, setup: payload.setup === true };
});

/**
 * 서버 액션용 관리자 인증 가드.
 * 서버 액션은 어떤 경로로든 POST 호출될 수 있어 미들웨어의 /admin 경로 보호를 우회하므로,
 * 관리자 전용 액션은 반드시 함수 첫 줄에서 호출해야 합니다.
 */
export async function requireAdmin(): Promise<{ username: string }> {
    // 개발 모드는 미들웨어와 동일하게 인증을 생략 (첫 요청에는 테스트 쿠키가 아직 없음)
    if (isDevMode()) return { username: 'local-test-admin' };
    const session = await getAdminSession();
    if (!session || session.setup) throw new Error('Unauthorized');
    return { username: session.admin.username };
}

/** 관리자 화면용: 끊긴 세션은 로그인으로, OTP 등록 전이면 보안 설정으로 보냄 */
export async function requireAdminPage(options: { allowSetup?: boolean } = {}): Promise<void> {
    if (isDevMode()) return;
    const session = await getAdminSession();
    if (!session) redirect('/login?expired=1');
    if (session.setup && !options.allowSetup) redirect('/admin/settings');
}

/** API 라우트용: 관리자 세션이면 true (401 응답 분기에 사용) */
export async function isAdminRequest(): Promise<boolean> {
    try {
        await requireAdmin();
        return true;
    } catch {
        return false;
    }
}

/** 관리자 세션 쿠키 발급. 비밀번호·OTP·패스키 로그인이 모두 이 함수를 씀 */
export async function issueAdminSession(
    admin: { id: number; username: string; session_version: number },
    options: { setup?: boolean } = {}
) {
    const token = signTempToken(
        { username: admin.username, aid: admin.id, sv: admin.session_version, ...(options.setup ? { setup: true } : {}) },
        SESSION_TTL_SECONDS
    );
    (await cookies()).set(SESSION_COOKIE, token, {
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
        maxAge: SESSION_TTL_SECONDS,
        path: '/',
    });
}

export async function clearAdminSession() {
    (await cookies()).delete(SESSION_COOKIE);
}
