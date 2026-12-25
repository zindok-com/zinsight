import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/db';
import { issueAdminSession } from '@/lib/admin-auth';
import { consumeAdminOtp } from '@/lib/admin-otp';
import { verifyTempToken } from '@/lib/temp-token';

const EXPIRED = '인증 시간이 지났습니다. 다시 로그인해 주세요.';

export async function POST(request: Request) {
    try {
        const body = await request.json().catch(() => null);
        const cookieStore = await cookies();
        const pending = cookieStore.get('mfa_pending')?.value;

        const decoded = pending ? verifyTempToken(pending) : null;
        if (!decoded || decoded.step !== 'mfa_pending' || !decoded.username) {
            return NextResponse.json({ success: false, error: EXPIRED }, { status: 401 });
        }

        const admin = await prisma.admin.findUnique({ where: { username: decoded.username } });
        if (!admin || !admin.two_factor_enabled) {
            return NextResponse.json({ success: false, error: EXPIRED }, { status: 401 });
        }

        const otp = await consumeAdminOtp(admin, body?.code, request.headers);
        if (!otp.ok) return NextResponse.json({ success: false, error: otp.error }, { status: otp.status });

        // 검증 완료 후 임시 세션 삭제 및 정식 세션 발급
        cookieStore.delete('mfa_pending');
        await issueAdminSession(admin);
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Verify 2FA error:', error);
        return NextResponse.json({ success: false, error: '처리하지 못했습니다. 잠시 후 다시 시도해 주세요.' }, { status: 500 });
    }
}
