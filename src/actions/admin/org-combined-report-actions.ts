'use server';

/**
 * 조직 통합 리포트 (/admin/companies/[id]/analytics/report) 데이터.
 * 기업 프로필 통계 + 연결된 공개 기사 전체의 기사별 통계 + 진사이트 카드 방문 요약을 한 번에 모은다.
 * 프로필·기사 수치는 조직 애널리틱스 화면(getOrgAnalyticsSummary)과 같은 GA4·Search Console 조회를 쓴다.
 */
import { requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/db';
import { getOrgAnalyticsSummary } from '@/actions/admin/analytics-actions';
import { getTrafficSourceDetailed } from '@/lib/analytics/ga4-client';
import { getPagePerformance } from '@/lib/analytics/gsc-client';
import { computeLinkPageStats, firstLinkPageStatsDate } from '@/lib/link-page-stats';
import { toSharedStats, type SharedLinkStats } from '@/lib/stats-share';
import type { CustomChannel } from '@/lib/analytics/types';

export type CombinedReportPeriod = 7 | 30 | 90 | 'all';

export interface CombinedArticleRow {
    id: number;
    title: string;
    publishedAt: string | null;
    url: string;
    views: number;
    profileClicks: number;
    searchImpressions: number | null;
    searchClicks: number | null;
}

export interface CombinedChannelRow {
    channel: CustomChannel;
    label: string;
    sessions: number;
}

/** Search Console은 최근 2일 데이터가 비어 있어 끝을 이틀 당긴다 (조직 애널리틱스와 같은 규칙) */
function gscRangeOf(periodDays: CombinedReportPeriod, endDate: string) {
    const end = new Date(Date.parse(endDate) - 2 * 86_400_000);
    const e = end.toISOString().slice(0, 10);
    if (periodDays === 'all') return { startDate: '2024-01-01', endDate: e };
    const start = new Date(end.getTime() - (periodDays - 1) * 86_400_000);
    return { startDate: start.toISOString().slice(0, 10), endDate: e };
}

const channelValue = (v: { value: number | null } | number | null | undefined) =>
    typeof v === 'number' ? v : (v?.value ?? 0);

/** 채널별 세션 합계 (여러 페이지의 유입 채널을 더함) */
function sumChannels(lists: Array<Array<{ channel: CustomChannel; channelLabel: string; sessions: unknown }>>): CombinedChannelRow[] {
    const map = new Map<CustomChannel, CombinedChannelRow>();
    for (const list of lists) {
        for (const row of list) {
            const cur = map.get(row.channel) ?? { channel: row.channel, label: row.channelLabel, sessions: 0 };
            cur.sessions += channelValue(row.sessions as { value: number | null });
            map.set(row.channel, cur);
        }
    }
    return [...map.values()].filter((r) => r.sessions > 0).sort((a, b) => b.sessions - a.sessions);
}

export async function getOrgCombinedReport(orgId: number, periodDays: CombinedReportPeriod) {
    await requireAdmin();
    const base = await getOrgAnalyticsSummary(orgId, periodDays);
    if (!base) return null;

    const range = base.dateRange;
    const gscRange = gscRangeOf(periodDays, range.endDate);
    const orgIdentifier = base.org.slug || String(base.org.id);

    // 외부에 내는 리포트라 공개 중인 기사만 (임시저장·삭제 기사 제외), 발행 순
    const posts = await prisma.magazinePost.findMany({
        where: {
            organizations: { some: { organizationId: orgId } },
            status: 'PUBLISHED',
            deletedAt: null,
        },
        select: {
            id: true,
            title: true,
            slug: true,
            publishedAt: true,
            createdAt: true,
            category: { select: { isLocal: true } },
            region: { select: { slug: true } },
        },
        orderBy: [{ publishedAt: 'asc' }, { id: 'asc' }],
    });

    const gaById = new Map(
        ((base.linkedArticles ?? []) as Array<{ id: number; viewCount: number; inboundClicks?: number }>).map((a) => [a.id, a])
    );

    const [articleExtras, profileSearch, cardStats] = await Promise.all([
        Promise.all(
            posts.map(async (p) => {
                const [search, channels] = await Promise.all([
                    getPagePerformance(p.slug, gscRange).catch(() => null),
                    getTrafficSourceDetailed(p.slug, range).catch(() => []),
                ]);
                return { id: p.id, search, channels };
            })
        ),
        getPagePerformance(orgIdentifier, gscRange).catch(() => null),
        (async (): Promise<SharedLinkStats | null> => {
            let from = range.startDate;
            if (periodDays === 'all') {
                const first = await firstLinkPageStatsDate(orgId);
                if (!first) return null;
                from = first;
            }
            const stats = await computeLinkPageStats(orgId, { from, to: range.endDate });
            if (!stats) return null;
            const shared = toSharedStats(base.org.name, stats, { hours: new Array(24).fill(0), countedFrom: null });
            return shared.hasData ? shared : null;
        })().catch(() => null),
    ]);
    const extraById = new Map(articleExtras.map((e) => [e.id, e]));

    const articles: CombinedArticleRow[] = posts.map((p) => {
        const ga = gaById.get(p.id);
        const extra = extraById.get(p.id);
        const path =
            p.category?.isLocal && p.region
                ? `/magazine/local/${p.region.slug}/${p.slug}`
                : `/magazine/tech-marketing/${p.slug}`;
        return {
            id: p.id,
            title: p.title,
            publishedAt: (p.publishedAt ?? p.createdAt)?.toISOString().slice(0, 10) ?? null,
            url: `https://www.zinsight.co.kr${path}`,
            views: ga?.viewCount ?? 0,
            profileClicks: ga?.inboundClicks ?? 0,
            searchImpressions: extra?.search?.impressions ?? null,
            searchClicks: extra?.search?.clicks ?? null,
        };
    });

    const sum = (pick: (a: CombinedArticleRow) => number | null) => articles.reduce((s, a) => s + (pick(a) ?? 0), 0);
    const articleTotals = {
        count: articles.length,
        views: sum((a) => a.views),
        profileClicks: sum((a) => a.profileClicks),
        searchImpressions: sum((a) => a.searchImpressions),
        searchClicks: sum((a) => a.searchClicks),
    };

    return {
        org: base.org,
        range,
        gscRange,
        periodDays,
        profile: {
            views: base.summary.profileViews,
            outboundClicks: base.summary.outboundClicks,
            articleClicks: base.summary.articleClicksFromProfile,
            searchImpressions: profileSearch?.impressions ?? null,
            searchClicks: profileSearch?.clicks ?? null,
            channels: sumChannels([base.trafficSources ?? []]),
            searchQueries: (base.searchQueries ?? []).slice(0, 10),
            outboundLinks: (base.outboundLinkTable ?? []).filter((l) => l.clicks > 0).slice(0, 8),
        },
        articles,
        articleTotals,
        articleChannels: sumChannels(articleExtras.map((e) => e.channels ?? [])),
        card: cardStats,
    };
}
