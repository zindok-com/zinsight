import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { clearAdminSession, getAdminSession, issueAdminSession } from '@/lib/admin-auth';

/** 로그아웃. { all: true }면 이 기기만 남기고 다른 모든 기기의 로그인을 끊음 */
export async function POST(request: Request) {
    try {
        const body = await request.json().catch(() => null);
        if (body?.all !== true) {
            await clearAdminSession();
            return NextResponse.json({ success: true });
        }
        const session = await getAdminSession();
        if (!session || session.setup) return NextResponse.json({ success: false, error: '로그인이 필요합니다.' }, { status: 401 });
        const admin = await prisma.admin.update({ where: { id: session.admin.id }, data: { session_version: { increment: 1 } } });
        await issueAdminSession(admin);
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Logout error:', error);
        return NextResponse.json({ success: false, error: '처리하지 못했습니다. 잠시 후 다시 시도해 주세요.' }, { status: 500 });
    }
}
