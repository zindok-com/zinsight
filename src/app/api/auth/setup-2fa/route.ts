import { NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { prisma } from '@/lib/db';
import { getAdminSession } from '@/lib/admin-auth';
import { consumeAdminOtp } from '@/lib/admin-otp';
import { generateSecret, getOtpauthUri } from '@/lib/totp';

/** OTP 등록·변경 1단계: 새 비밀키 발급. 이미 OTP를 쓰는 계정은 현재 코드를 먼저 확인 (세션만 훔쳐 OTP를 바꾸지 못하게) */
export async function POST(request: Request) {
    try {
        const session = await getAdminSession();
        if (!session) return NextResponse.json({ success: false, error: '로그인이 필요합니다.' }, { status: 401 });
        const { admin } = session;

        if (admin.two_factor_enabled) {
            // OTP 등록 전에 받은 제한 세션으로는 바꿀 수 없음 (다른 곳에서 이미 등록을 마친 경우)
            if (session.setup) return NextResponse.json({ success: false, error: '다시 로그인해 주세요.' }, { status: 401 });
            const body = await request.json().catch(() => null);
            const otp = await consumeAdminOtp(admin, body?.code, request.headers);
            if (!otp.ok) return NextResponse.json({ success: false, error: otp.error }, { status: otp.status });
        }

        const secret = generateSecret();
        const qrCodeUrl = await QRCode.toDataURL(getOtpauthUri(admin.username, secret), { width: 240, margin: 2 });

        // 새 코드를 확인하기 전까지는 임시 키로만 저장
        await prisma.admin.update({ where: { id: admin.id }, data: { two_factor_temp: secret } });

        return NextResponse.json({ success: true, secret, qrCodeUrl });
    } catch (error) {
        console.error('Setup 2FA error:', error);
        return NextResponse.json({ success: false, error: '처리하지 못했습니다. 잠시 후 다시 시도해 주세요.' }, { status: 500 });
    }
}
