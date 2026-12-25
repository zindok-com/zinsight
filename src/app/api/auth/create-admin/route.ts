import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAdminSession } from '@/lib/admin-auth';
import { consumeAdminOtp } from '@/lib/admin-otp';
import { hashPassword, passwordProblem } from '@/lib/password';

export async function POST(request: Request) {
    try {
        const session = await getAdminSession();
        if (!session || session.setup) return NextResponse.json({ success: false, error: '로그인이 필요합니다.' }, { status: 401 });
        if (!session.admin.two_factor_enabled) {
            return NextResponse.json({ success: false, error: '관리자를 추가하려면 먼저 본인 계정에 OTP를 등록해 주세요.' }, { status: 403 });
        }

        const body = await request.json().catch(() => null);
        const newUsername = typeof body?.newUsername === 'string' ? body.newUsername.trim() : '';
        const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

        // 입력값부터 확인 (OTP는 한 번만 쓸 수 있으므로 마지막에 확인)
        if (!/^[A-Za-z0-9._@-]{3,100}$/.test(newUsername)) {
            return NextResponse.json({ success: false, error: '아이디는 영문, 숫자, . _ @ - 로 3자 이상 입력해 주세요.' }, { status: 400 });
        }
        const problem = passwordProblem(newPassword, newUsername);
        if (problem) return NextResponse.json({ success: false, error: problem }, { status: 400 });

        const otp = await consumeAdminOtp(session.admin, body?.otpCode, request.headers);
        if (!otp.ok) return NextResponse.json({ success: false, error: otp.error }, { status: otp.status });

        const existing = await prisma.admin.findUnique({ where: { username: newUsername }, select: { id: true } });
        if (existing) return NextResponse.json({ success: false, error: '이미 있는 관리자 아이디입니다.' }, { status: 400 });

        await prisma.admin.create({ data: { username: newUsername, password_hash: hashPassword(newPassword) } });
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Create admin error:', error);
        return NextResponse.json({ success: false, error: '처리하지 못했습니다. 잠시 후 다시 시도해 주세요.' }, { status: 500 });
    }
}
