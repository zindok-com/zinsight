import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/admin-auth';
import { isDevMode } from '@/lib/token-config';

export async function GET() {
    try {
        const session = await getAdminSession();
        if (!session) {
            // 개발 DB에 관리자가 한 명도 없을 때도 화면은 열리게 함
            if (isDevMode()) return NextResponse.json({ success: true, enabled: false, setupRequired: false });
            return NextResponse.json({ success: false, error: '로그인이 필요합니다.' }, { status: 401 });
        }
        return NextResponse.json({ success: true, enabled: session.admin.two_factor_enabled, setupRequired: session.setup });
    } catch (error) {
        console.error('Get 2FA status error:', error);
        return NextResponse.json({ success: false, error: '처리하지 못했습니다. 잠시 후 다시 시도해 주세요.' }, { status: 500 });
    }
}
