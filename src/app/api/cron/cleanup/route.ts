import { NextResponse, type NextRequest } from 'next/server';
import { deleteExpiredInquiries } from '@/lib/inquiry-cleanup';

/**
 * 보관 기간이 지난 문의 삭제. Vercel Cron이 하루 한 번 부른다 (vercel.json).
 * CRON_SECRET이 있으면 Vercel이 보내는 Authorization 값으로 확인한다.
 * 없어도 보관 기간이 지난 행만 지우므로 외부에서 불러도 결과는 같다
 */
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    const secret = process.env.CRON_SECRET?.trim();
    if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) {
        return NextResponse.json({ ok: false }, { status: 401 });
    }
    try {
        const deleted = await deleteExpiredInquiries();
        console.log('[cleanup] 보관 기간 지난 문의 삭제:', deleted);
        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error('[cleanup] 실패:', error instanceof Error ? error.message : error);
        return NextResponse.json({ ok: false }, { status: 500 });
    }
}
