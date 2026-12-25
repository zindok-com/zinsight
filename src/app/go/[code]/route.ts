import { NextResponse, after, type NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { SITE_BASE_URL } from '@/lib/site';
import { buildQrDestination } from '@/lib/qr-link';
import { deviceFromUserAgent, isBotUserAgent } from '@/lib/bot-ua';

// 모드 변경이 바로 반영되도록 캐시하지 않음 (301 금지, 302 + no-store)
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0', 'X-Robots-Tag': 'noindex, nofollow' };

function redirectTo(location: string) {
    return NextResponse.redirect(location, { status: 302, headers: NO_STORE });
}

// KST 기준 오늘 날짜 (DATE 컬럼 저장용 UTC 자정 값)
function kstToday(): Date {
    const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
    return new Date(`${ymd}T00:00:00.000Z`);
}

async function handle(request: NextRequest, code: string, countScan: boolean) {
    const normalized = code.trim().toLowerCase();
    const link = await prisma.qrLink
        .findUnique({
            where: { code: normalized },
            include: { organization: { select: { id: true, slug: true, card_enabled: true } } },
        })
        .catch(() => null);

    // 미등록·비활성 code는 홈으로
    if (!link || !link.is_active) return redirectTo(`${SITE_BASE_URL}/`);

    const ua = request.headers.get('user-agent') ?? '';
    const purpose = request.headers.get('sec-purpose') ?? request.headers.get('purpose') ?? '';
    // 메신저 링크 미리보기·검색 크롤러·프리페치는 스캔 집계에서 제외
    if (countScan && !isBotUserAgent(ua) && !/prefetch/i.test(purpose)) {
        const device = deviceFromUserAgent(ua);
        const date = kstToday();
        // 응답을 먼저 보내고 집계는 뒤에서 처리 (리다이렉트 지연 방지)
        after(async () => {
            await prisma.qrScanDaily
                .upsert({
                    where: { qr_link_id_date_device: { qr_link_id: link.id, date, device } },
                    create: { qr_link_id: link.id, date, device, count: 1 },
                    update: { count: { increment: 1 } },
                })
                .catch((error) => console.error('QR 스캔 집계 실패:', error));
        });
    }

    const slugOrId = link.organization.slug || String(link.organization.id);
    // 카드를 공개하지 않은 회사의 카드용 QR은 프로필로 (인쇄된 QR은 계속 쓸 수 있게)
    const mode = link.mode === 'links' && !link.organization.card_enabled ? 'profile' : link.mode;
    return redirectTo(buildQrDestination(normalized, slugOrId, mode, link.channel));
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
    const { code } = await params;
    return handle(request, code, true);
}

// curl -I 등 HEAD 요청은 같은 응답을 주되 집계하지 않음
export async function HEAD(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
    const { code } = await params;
    return handle(request, code, false);
}
