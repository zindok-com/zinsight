import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminSession, issueAdminSession } from '@/lib/admin-auth';
import { matchTOTPStep } from '@/lib/totp';

/** OTP 등록·변경 2단계: 새 코드를 확인해 적용하고, 다른 기기의 로그인을 모두 끊음 */
export async function POST(request: Request) {
    try {
        const session = await getAdminSession();
        if (!session) return NextResponse.json({ success: false, error: '로그인이 필요합니다.' }, { status: 401 });
        const { admin } = session;
        if (!admin.two_factor_temp || (session.setup && admin.two_factor_enabled)) {
            return NextResponse.json({ success: false, error: 'OTP 등록을 처음부터 다시 시작해 주세요.' }, { status: 400 });
        }

        // 새 비밀키는 방금 이 화면에 보여 준 값이라 추측으로 얻을 것이 없음 (시도 제한은 기존 OTP 확인에만 적용)
        const body = await request.json().catch(() => null);
        const step = typeof body?.code === 'string' ? matchTOTPStep(body.code, admin.two_factor_temp) : null;
        if (step === null) {
            return NextResponse.json({ success: false, error: 'OTP 코드가 올바르지 않습니다.' }, { status: 400 });
        }

        const updated = await prisma.admin.update({
            where: { id: admin.id },
            data: {
                two_factor_secret: admin.two_factor_temp,
                two_factor_enabled: true,
                two_factor_temp: null,
                two_factor_last_step: step,
                session_version: { increment: 1 },
            },
        });
        await issueAdminSession(updated);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Confirm 2FA setup error:', error);
        return NextResponse.json({ success: false, error: '처리하지 못했습니다. 잠시 후 다시 시도해 주세요.' }, { status: 500 });
    }
}
