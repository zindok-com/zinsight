import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/db';
import { issueAdminSession } from '@/lib/admin-auth';
import { authRateLimit } from '@/lib/auth-rate-limit';
import { signTempToken } from '@/lib/temp-token';
import { DUMMY_PASSWORD_HASH, verifyPassword, needsRehash, hashPassword } from '@/lib/password';
import { clientIpFromHeaders, HOUR, MINUTE } from '@/lib/rate-limit';

export async function POST(request: Request) {
    try {
        const body = await request.json().catch(() => null);
        const username = typeof body?.username === 'string' ? body.username : '';
        const password = typeof body?.password === 'string' ? body.password : '';

        if (!username || !password || username.length > 100 || password.length > 200) {
            return NextResponse.json({ success: false, error: '아이디와 비밀번호를 입력해 주세요.' }, { status: 400 });
        }

        // 비밀번호 무차별 대입 방지. 아이디 전체 한도는 넉넉히 둬서 외부인이 특정 계정을 쉽게 잠그지 못하게 함
        const ip = clientIpFromHeaders(request.headers);
        const account = username.toLowerCase();
        const allowed = await Promise.all([
            authRateLimit(`login-ip:${ip}`, 20, 15 * MINUTE),
            authRateLimit(`login-ip-user:${ip}:${account}`, 10, 15 * MINUTE),
            authRateLimit(`login-user:${account}`, 100, HOUR),
        ]);
        if (allowed.includes(false)) {
            return NextResponse.json({ success: false, error: '로그인 시도가 너무 많습니다. 15분 후 다시 시도해 주세요.' }, { status: 429 });
        }

        const admin = await prisma.admin.findUnique({ where: { username } });

        // 없는 아이디도 같은 시간이 걸리게 가짜 해시로 계산 (응답 속도로 아이디를 알아내지 못하게)
        const passwordOk = verifyPassword(password, admin?.password_hash ?? DUMMY_PASSWORD_HASH);
        if (!admin || !passwordOk) {
            return NextResponse.json({ success: false, error: '아이디 또는 비밀번호가 올바르지 않습니다.' }, { status: 401 });
        }

        // 구형(반복 횟수 낮은) 해시는 비밀번호를 알고 있는 이 시점에 강화된 형식으로 교체
        if (needsRehash(admin.password_hash)) {
            try {
                await prisma.admin.update({
                    where: { id: admin.id },
                    data: { password_hash: hashPassword(password) },
                });
            } catch (rehashError) {
                console.error('Password rehash failed:', rehashError);
            }
        }

        if (admin.two_factor_enabled) {
            // OTP 입력 대기 토큰 (5분)
            const tempToken = signTempToken({ step: 'mfa_pending', username: admin.username }, 300);
            (await cookies()).set('mfa_pending', tempToken, {
                httpOnly: true,
                secure: true,
                sameSite: 'strict',
                maxAge: 300,
                path: '/',
            });
            return NextResponse.json({ success: true, require2fa: true });
        }

        // OTP가 없는 계정은 OTP 등록만 할 수 있는 세션을 발급 (등록을 마치면 정식 세션으로 바뀜)
        await issueAdminSession(admin, { setup: true });
        return NextResponse.json({ success: true, require2fa: false, setupRequired: true });
    } catch (error) {
        console.error('Login error:', error);
        return NextResponse.json({ success: false, error: '처리하지 못했습니다. 잠시 후 다시 시도해 주세요.' }, { status: 500 });
    }
}
