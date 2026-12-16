'use server';

/**
 * 조직 통합 리포트 (/admin/companies/[id]/analytics/report) 데이터.
 * 기업 프로필 통계 + 연결된 공개 기사 전체의 기사별 통계 + 진사이트 카드 방문 요약을 한 번에 모은다.
 * 프로필·기사 수치는 조직 애널리틱스 화면(getOrgAnalyticsSummary)과 같은 GA4·Search Console 조회를 쓴다.
 * 연결 기사 전체의 추이·플랫폼·지역·기기·검색어는 기사 주소 정규식 하나로 묶어 한 번씩만 조회한다.
 */
import { requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/db';
import { getOrgAnalyticsSummary } from '@/actions/admin/analytics-actions';
import {
    getArticlePageviews,
    getPlatformTrafficBreakdown,
    getTrafficSourceDetailed,
    getVisitorAttributes,
    getVisitorGeography,
} from '@/lib/analytics/ga4-client';
import { getPagePerformance, getSearchQueries } from '@/lib/analytics/gsc-client';
import type { PagePerformance } from '@/lib/analytics/gsc-client';
import { articlePagesScope, profilePageScope } from '@/lib/analytics/page-scope';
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
    /** 구글 검색 평균 순위 (노출 가중), 노출이 없으면 null */
    searchPosition: number | null;
}

/** 검색 수치를 읽는 데 필요한 보조 수치 (리포트의 '수치 읽는 법') */
export interface CombinedSearchNotes {
    /** 구글 이미지 검색 노출 (웹 검색 노출과 따로 셈, 합계에 넣지 않음) */
    imageImpressions: { profile: number; articles: number };
    /** 검색어별로 확인되는 노출 / 웹 검색 노출 전체. 구글은 검색 횟수가 적은 검색어를 공개하지 않는다 */
    queryCoverage: { withQuery: number; total: number };
    /** GA4 기준 구글에서 들어온 방문(세션). Search Console 클릭과 비교용 */
    googleVisits: { profile: number; articles: number };
}

export interface CombinedChannelRow {
    channel: CustomChannel;
    label: string;
    sessions: number;
}

/** 추이 막대 한 칸 (일 또는 월) */
export interface CombinedTrendPoint {
    key: string; // YYYY-MM-DD 또는 YYYY-MM
    profile: number;
    articles: number;
}

export interface CombinedNamedRow {
    key: string;
    name: string;
    sessions: number;
    share: number; // 0~1
}

export interface CombinedQueryRow {
    query: string;
    impressions: number;
    clicks: number;
    source: 'profile' | 'articles' | 'both';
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

/** 이름별 세션 합산 → 비중 계산, 많은 순 */
function sumNamed(rows: Array<{ key: string; name: string; sessions: number }>): CombinedNamedRow[] {
    const map = new Map<string, { key: string; name: string; sessions: number }>();
    for (const r of rows) {
        if (!r.sessions) continue;
        const cur = map.get(r.key) ?? { key: r.key, name: r.name, sessions: 0 };
        cur.sessions += r.sessions;
        map.set(r.key, cur);
    }
    const total = [...map.values()].reduce((s, r) => s + r.sessions, 0);
    return [...map.values()]
        .sort((a, b) => b.sessions - a.sessions)
        .map((r) => ({ ...r, share: total > 0 ? r.sessions / total : 0 }));
}

const ymd = (gaDate: string) => `${gaDate.slice(0, 4)}-${gaDate.slice(4, 6)}-${gaDate.slice(6, 8)}`;

/**
 * 프로필·기사 조회 추이. 기간이 정해져 있으면 일 단위(빈 날 0), 누적이면 월 단위
 * (첫 데이터 달 ~ 이번 달, 빈 달 0)
 */
function buildTrend(
    profile: Array<{ date: string; views: number }>,
    articles: Array<{ date: string; views: number }>,
    range: { startDate: string; endDate: string },
    monthly: boolean
): CombinedTrendPoint[] {
    const bucket = (gaDate: string) => (monthly ? ymd(gaDate).slice(0, 7) : ymd(gaDate));
    const map = new Map<string, CombinedTrendPoint>();
    const add = (rows: Array<{ date: string; views: number }>, field: 'profile' | 'articles') => {
        for (const r of rows) {
            if (!/^\d{8}$/.test(r.date)) continue;
            const key = bucket(r.date);
            const cur = map.get(key) ?? { key, profile: 0, articles: 0 };
            cur[field] += r.views;
            map.set(key, cur);
        }
    };
    add(profile, 'profile');
    add(articles, 'articles');

    const keys: string[] = [];
    if (monthly) {
        const present = [...map.keys()].sort();
        if (present.length === 0) return [];
        let [y, m] = present[0].split('-').map(Number);
        const [ey, em] = range.endDate.slice(0, 7).split('-').map(Number);
        while (y < ey || (y === ey && m <= em)) {
            keys.push(`${y}-${String(m).padStart(2, '0')}`);
            m += 1;
            if (m > 12) {
                m = 1;
                y += 1;
            }
        }
    } else {
        for (let t = Date.parse(range.startDate); t <= Date.parse(range.endDate); t += 86_400_000) {
            keys.push(new Date(t).toISOString().slice(0, 10));
        }
    }
    return keys.map((key) => map.get(key) ?? { key, profile: 0, articles: 0 });
}

/** 프로필·기사 검색어를 합쳐 노출 많은 순 상위 limit개 */
function mergeQueries(
    profile: Array<{ query: string; impressions: number; clicks: number }>,
    articles: Array<{ query: string; impressions: number; clicks: number }>,
    limit: number
): CombinedQueryRow[] {
    const map = new Map<string, CombinedQueryRow>();
    const add = (rows: typeof profile, source: 'profile' | 'articles') => {
        for (const r of rows) {
            if (!r.query) continue;
            const cur = map.get(r.query);
            if (cur) {
                cur.impressions += r.impressions;
                cur.clicks += r.clicks;
                if (cur.source !== source) cur.source = 'both';
            } else {
                map.set(r.query, { query: r.query, impressions: r.impressions, clicks: r.clicks, source });
            }
        }
    };
    add(profile, 'profile');
    add(articles, 'articles');
    return [...map.values()].sort((a, b) => b.impressions - a.impressions || b.clicks - a.clicks).slice(0, limit);
}

export async function getOrgCombinedReport(orgId: number, periodDays: CombinedReportPeriod) {
    await requireAdmin();
    const base = await getOrgAnalyticsSummary(orgId, periodDays);
    if (!base) return null;

    const range = base.dateRange;
    const gscRange = gscRangeOf(periodDays, range.endDate);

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
    const articleScope = articlePagesScope(posts.map((p) => p.slug));

    const profileScope = profilePageScope(base.org.slug, base.org.id);
    const noSearch = async (): Promise<PagePerformance | null> => null;
    const [articleSearch, profileSearch, cardStats, articleAll, profileImage, articleImage, profileQueries] = await Promise.all([
        // 기사마다 그 기사 주소만 (slug 포함 조건이면 slug가 겹치는 다른 기사 노출까지 더해진다)
        Promise.all(
            posts.map(async (p) => ({
                id: p.id,
                search: await getPagePerformance(articlePagesScope([p.slug]) ?? p.slug, gscRange).catch(() => null),
            }))
        ),
        getPagePerformance(profileScope, gscRange).catch(() => null),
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
        // 연결 기사 전체를 한 번에: 유입 채널·일자별 조회·세부 플랫폼·지역·기기·검색어
        (async () => {
            if (!articleScope) return null;
            const [channels, daily, platforms, geography, attributes, queries] = await Promise.all([
                getTrafficSourceDetailed(articleScope, range).catch(() => []),
                getArticlePageviews(articleScope, range).catch(() => null),
                getPlatformTrafficBreakdown(articleScope, range).catch(() => []),
                getVisitorGeography(articleScope, range).catch(() => null),
                getVisitorAttributes(articleScope, range).catch(() => null),
                // 공개 비율 계산을 위해 검색어 전체를 받는다 (표에는 상위만)
                getSearchQueries(articleScope, gscRange, 1000).catch(() => []),
            ]);
            return { channels, daily, platforms, geography, attributes, queries };
        })(),
        getPagePerformance(profileScope, gscRange, 'image').catch(() => null),
        articleScope ? getPagePerformance(articleScope, gscRange, 'image').catch(() => null) : noSearch(),
        getSearchQueries(profileScope, gscRange, 1000).catch(() => []),
    ]);
    const searchById = new Map(articleSearch.map((e) => [e.id, e.search]));

    const articles: CombinedArticleRow[] = posts.map((p) => {
        const ga = gaById.get(p.id);
        const search = searchById.get(p.id);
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
            searchImpressions: search?.impressions ?? null,
            searchClicks: search?.clicks ?? null,
            searchPosition: search && search.impressions > 0 ? search.position : null,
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

    const totalWebImpressions = (profileSearch?.impressions ?? 0) + articleTotals.searchImpressions;
    const queryImpressions = [...profileQueries, ...(articleAll?.queries ?? [])].reduce((s, q) => s + q.impressions, 0);
    const googleSessions = (list: Array<{ key: string; sessions: number }> | undefined) =>
        (list ?? []).filter((p) => p.key === 'google').reduce((s, p) => s + p.sessions, 0);
    const searchNotes: CombinedSearchNotes = {
        imageImpressions: { profile: profileImage?.impressions ?? 0, articles: articleImage?.impressions ?? 0 },
        queryCoverage: { withQuery: Math.min(queryImpressions, totalWebImpressions), total: totalWebImpressions },
        googleVisits: { profile: googleSessions(base.platformBreakdown), articles: googleSessions(articleAll?.platforms) },
    };

    // 프로필 + 기사 합산 방문 특성
    const platforms = sumNamed(
        [...(base.platformBreakdown ?? []), ...(articleAll?.platforms ?? [])].map((p) => ({ key: p.key, name: p.label, sessions: p.sessions }))
    );
    const cities = sumNamed(
        [...(base.geography ?? []), ...(articleAll?.geography ?? [])].map((g) => ({ key: g.city, name: g.city, sessions: g.sessions }))
    );
    const devices = sumNamed(
        [...(base.visitorAttributes?.devices ?? []), ...(articleAll?.attributes?.devices ?? [])].map((d) => ({
            key: d.device,
            name: d.device,
            sessions: d.sessions,
        }))
    );
    const newVsReturning = sumNamed(
        [...(base.visitorAttributes?.newVsReturning ?? []), ...(articleAll?.attributes?.newVsReturning ?? [])]
            .filter((r) => r.type === 'new' || r.type === 'returning') // '(not set)' 제외
            .map((r) => ({
            key: r.type,
            name: r.type,
            sessions: r.sessions,
        }))
    );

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
            searchPosition: profileSearch && profileSearch.impressions > 0 ? profileSearch.position : null,
            channels: sumChannels([base.trafficSources ?? []]),
            outboundLinks: (base.outboundLinkTable ?? []).filter((l) => l.clicks > 0).slice(0, 8),
        },
        articles,
        articleTotals,
        articleChannels: sumChannels([articleAll?.channels ?? []]),
        /** 프로필·기사 합산 유입 채널 (요약 문장용) */
        totalChannels: sumChannels([base.trafficSources ?? [], articleAll?.channels ?? []]),
        trend: buildTrend(base.pageviews ?? [], articleAll?.daily ?? [], range, periodDays === 'all'),
        trendMonthly: periodDays === 'all',
        platforms: platforms.slice(0, 8),
        cities: cities.filter((c) => c.key !== '(not set)').slice(0, 6),
        devices,
        newVsReturning,
        searchQueries: mergeQueries(profileQueries, articleAll?.queries ?? [], 12),
        searchNotes,
        card: cardStats,
    };
}
