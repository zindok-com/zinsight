import type { Metadata } from 'next';
import { requireAdminPage } from '@/lib/admin-auth';
import { prisma } from '@/lib/db';
import { CARD_THEME_INFO, toCardTheme } from '@/lib/card-theme';
import { CardsAdminClient } from './CardsAdminClient';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '진사이트 카드 관리' };

const VIEW_DAYS = 30;

/** 진사이트 카드 관리: 카드 등록·공개, 명함·SNS용 QR 연결 */
export default async function CardsAdminPage({ searchParams }: { searchParams: Promise<{ section?: string }> }) {
    await requireAdminPage();
    const { section } = await searchParams;
    // 집계 날짜는 KST 일자를 UTC 자정으로 저장한다. 오늘을 포함한 최근 30일
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
    const since = new Date(Date.parse(`${today}T00:00:00.000Z`) - (VIEW_DAYS - 1) * 86_400_000);
    const [orgs, views] = await Promise.all([
        prisma.organization.findMany({
            orderBy: { company_name: 'asc' },
            select: {
                id: true,
                company_name: true,
                slug: true,
                card_registered_at: true,
                card_enabled: true,
                card_theme: true,
                qrLinks: { where: { is_active: true, mode: 'links' }, select: { code: true } },
            },
        }),
        prisma.linkPageDaily.groupBy({ by: ['organization_id'], where: { event: 'view', date: { gte: since } }, _sum: { count: true } }),
    ]);
    const viewsOf = new Map(views.map((v) => [v.organization_id, v._sum.count ?? 0]));

    return (
        <CardsAdminClient
            initialSection={section}
            cards={orgs.map((o) => ({
                id: o.id,
                name: o.company_name,
                path: `/companies/${encodeURIComponent(o.slug || String(o.id))}/links/preview`,
                registeredAt: o.card_registered_at?.toISOString() ?? null,
                enabled: o.card_enabled,
                theme: CARD_THEME_INFO[toCardTheme(o.card_theme)].label,
                qrCodes: o.qrLinks.map((q) => q.code),
                views: viewsOf.get(o.id) ?? 0,
            }))}
        />
    );
}
