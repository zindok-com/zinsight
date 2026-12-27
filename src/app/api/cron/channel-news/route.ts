import { NextResponse, type NextRequest } from 'next/server';
import { refreshAllChannelNews } from '@/lib/channel-news-store';

/**
 * 공식 채널 소식 갱신. Vercel Cron이 하루 한 번 부른다 (vercel.json).
 * CRON_SECRET이 있으면 Authorization 값으로 확인한다. 없어도 12시간 안에 확인한 채널은 건너뛰므로 반복 호출이 외부 요청으로 이어지지 않는다
 */
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request: NextRequest) {
    const secret = process.env.CRON_SECRET?.trim();
    if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) {
        return NextResponse.json({ ok: false }, { status: 401 });
    }
    try {
        const result = await refreshAllChannelNews();
        console.log('[channel-news] 갱신:', result);
        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error('[channel-news] 실패:', error instanceof Error ? error.message : error);
        return NextResponse.json({ ok: false }, { status: 500 });
    }
}
