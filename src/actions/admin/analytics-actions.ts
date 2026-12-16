'use server';

import { requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/db';
import * as cheerio from 'cheerio';
import {
    getArticlePageviews,
    getArticleEventCounts,
    getTrafficSourceDetailed,
    getPlatformTrafficBreakdown,
    getRealtimeOverview,
    getVisitorAttributes,
    getVisitorGeography,
    getGlobalDashboardStats,
    getOutboundLinkClicksByUrl,
    getBatchArticlesStats,
    type DateRange,
} from '@/lib/analytics/ga4-client';
import {
    getPagePerformance,
    getSearchAppearanceBreakdown,
    getGenerativeAIPerformance,
    getSearchQueries,
} from '@/lib/analytics/gsc-client';
import { profilePageScope } from '@/lib/analytics/page-scope';
import {
    getOrRunAeoAuditForArticle,
    getOrRunAeoAuditForOrganization,
} from '@/actions/aeo-actions';

// ── 링크 추출 헬퍼 (cheerio HTML 파서) ───────────────────────────
function extractExternalLinks(htmlContent: string): string[] {
    if (!htmlContent) return [];
    const $ = cheerio.load(htmlContent);
    const links: string[] = [];
    $('a[href]').each((_, el) => {
        const href = $(el).attr('href') ?? '';
        if (
            (href.startsWith('http://') || href.startsWith('https://')) &&
            !href.includes('zinsight.co.kr')
        ) {
            links.push(href);
        }
    });
    return [...new Set(links)];
}


// ── 날짜 범위 헬퍼 ────────────────────────────────────────────────
function buildDateRange(periodDays: number | 'all'): DateRange {
    const end = new Date();
    const endDate = end.toISOString().split('T')[0];
    if (periodDays === 'all') return { startDate: '2024-01-01', endDate };
    const start = new Date();
    start.setDate(end.getDate() - (periodDays - 1));
    return { startDate: start.toISOString().split('T')[0], endDate };
}

function buildGscDateRange(periodDays: number | 'all'): DateRange {
    const now = new Date();
    const end = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
    const endDate = end.toISOString().split('T')[0];
    if (periodDays === 'all') return { startDate: '2024-01-01', endDate };
    const start = new Date(end.getTime() - (periodDays - 1) * 24 * 60 * 60 * 1000);
    return { startDate: start.toISOString().split('T')[0], endDate };
}

// ── 전체 대시보드 요약 통계 (핵심 지표 1종만 조회, 상세는 관제 센터에서 조회) ──
export async function getDashboardAnalytics(periodDays: number = 7) {
    await requireAdmin();
    const dateRange = buildDateRange(periodDays);
    const ga4Data = await getGlobalDashboardStats(dateRange).catch(() => null);

    if (ga4Data && ga4Data.dailyData.length > 0) {
        const dauData = ga4Data.dailyData.map((d) => ({ date: d.date, dau: d.dau }));
        const performanceData = ga4Data.dailyData.map((d) => ({
            date: d.date,
            impressions: d.sessions,
            views: d.views,
            uniqueViews: d.dau,
        }));
        const totalSessions = ga4Data.summary.totalSessions;
        const totalViews = ga4Data.summary.totalViews;
        return {
            dauData,
            performanceData,
            summary: {
                totalDau: ga4Data.summary.totalDau,
                totalImpressions: totalSessions,
                totalViews,
                avgCtr: totalSessions > 0 ? Math.round((totalViews / totalSessions) * 100) : 0,
            },
        };
    }

    return {
        dauData: [],
        performanceData: [],
        summary: { totalDau: 0, totalImpressions: 0, totalViews: 0, avgCtr: 0 },
    };
}

// ── 포스트 목록 (대용량 본문 content 제외, 목록 UI 필수 필드만 select) ──
export async function getPostsWithAnalytics() {
    await requireAdmin();
    const posts = await prisma.magazinePost.findMany({
        where: { deletedAt: null },
        select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            thumbnailUrl: true,
            authorId: true,
            authorName: true,
            categoryId: true,
            regionId: true,
            publishedAt: true,
            createdAt: true,
            author: { select: { id: true, name: true } },
            category: { select: { id: true, name: true, slug: true, isLocal: true } },
            region: { select: { id: true, name: true, slug: true } },
        },
        orderBy: { createdAt: 'desc' },
    });
    return posts.map((post) => ({
        ...post,
        authorName: post.author?.name || post.authorName,
    }));
}

// ── 포스트 단건 상세 (목록에서 행 클릭 시 미리보기 드로어용 온디맨드 조회) ──
export async function getMagazinePostDetailById(postId: number) {
    await requireAdmin();
    return prisma.magazinePost.findUnique({
        where: { id: postId },
        select: {
            id: true,
            summary: true,
            content: true,
            viewCount: true,
            updatedAt: true,
        },
    });
}

// ── 기사 성과 순위표 (F-12) ───────────────────────────────────────
export async function getRecentArticlesLeaderboard(periodDays: number = 30, limit: number = 50) {
    await requireAdmin();
    // 1. 최근 발행 기사 목록 추출
    const recentPosts = await prisma.magazinePost.findMany({
        where: { deletedAt: null, status: 'PUBLISHED' },
        orderBy: [
            { publishedAt: 'desc' },
            { createdAt: 'desc' }
        ],
        take: limit,
        select: { id: true, title: true, slug: true, publishedAt: true, createdAt: true },
    });

    if (recentPosts.length === 0) return [];

    const dateRange = buildDateRange(periodDays);

    // 2. 전체 기사 통계 일괄 조회 (개별 기사별 100건 동시 호출 대신 2건의 GA4 쿼리로 처리하여 쿼터 초과 방지)
    const slugs = recentPosts.map((post) => post.slug);
    const statsMap = await getBatchArticlesStats(slugs, dateRange);

    const leaderboard = recentPosts.map((post) => {
        const stats = statsMap.get(post.slug) ?? { views: 0, radarClicks: 0 };
        return {
            id: post.id,
            title: post.title,
            slug: post.slug,
            publishedAt: post.publishedAt || post.createdAt,
            views: stats.views,
            radarClicks: stats.radarClicks,
        };
    });

    // 3. 조회수 기준 내림차순 정렬
    leaderboard.sort((a, b) => b.views - a.views);
    return leaderboard;
}


// ── 기사 통합 애널리틱스 (F-08/F-13/F-05/F-02 포함) ────────────────
export async function getArticleAnalyticsSummary(
    postId: number,
    periodDays: number | 'all' = 30,
) {
    await requireAdmin();
    const post = await prisma.magazinePost.findUnique({
        where: { id: postId },
        include: {
            category: true,
            region: true,
            organizations: {
                include: {
                    organization: {
                        select: { id: true, company_name: true, slug: true },
                    },
                },
            },
        },
    });
    if (!post) return null;


    const dateRange = buildDateRange(periodDays);
    const gscDateRange = buildGscDateRange(periodDays);
    const isLocal = post.category?.isLocal && post.region;
    const pageUrl = isLocal
        ? `https://www.zinsight.co.kr/magazine/local/${post.region?.slug}/${post.slug}`
        : `https://www.zinsight.co.kr/magazine/tech-marketing/${post.slug}`;

    // content HTML에서 외부 링크 추출 (cheerio)
    const registeredLinks = extractExternalLinks(post.content ?? '');

    // GA4·GSC 병렬 호출 (에러 격리: 개별 지표 실패가 전체 화면을 중단시키지 않음)
    const [
        pageviews,
        radarClicks,
        outboundClicks,
        trafficSources,
        platformBreakdown,
        geography,
        visitorAttributes,
        gscPerf,
        gscAppearance,
        gscGenerativeAI,
        searchQueries,
        outboundLinkClicks,
        aeoAudit,
    ] = await Promise.all([
        getArticlePageviews(post.slug, dateRange).catch((err) => {
            console.error('[analytics] getArticlePageviews failed:', err?.message, err?.stack);
            return null;
        }),
        getArticleEventCounts(post.slug, 'radar_profile_click', dateRange).catch((err) => {
            console.error('[analytics] radar_profile_click failed:', err?.message, err?.stack);
            return null;
        }),
        getArticleEventCounts(post.slug, 'outbound_link_click', dateRange).catch((err) => {
            console.error('[analytics] outbound_link_click failed:', err?.message, err?.stack);
            return null;
        }),
        getTrafficSourceDetailed(post.slug, dateRange).catch((err) => {
            console.error('[analytics] getTrafficSourceDetailed failed:', err?.message, err?.stack);
            return [];
        }),
        getPlatformTrafficBreakdown(post.slug, dateRange).catch((err) => {
            console.error('[analytics] getPlatformTrafficBreakdown failed:', err?.message, err?.stack);
            return [];
        }),
        getVisitorGeography(post.slug, dateRange).catch((err) => {
            console.error('[analytics] getVisitorGeography failed:', err?.message, err?.stack);
            return null;
        }),
        getVisitorAttributes(post.slug, dateRange).catch((err) => {
            console.error('[analytics] getVisitorAttributes failed:', err?.message, err?.stack);
            return { devices: [], hours: [], newVsReturning: [], browsers: [] };
        }),
        getPagePerformance(post.slug, gscDateRange).catch((err) => {
            console.error('[analytics] getPagePerformance failed:', err?.message, err?.stack);
            return null;
        }),
        getSearchAppearanceBreakdown(post.slug, gscDateRange).catch((err) => {
            console.error('[analytics] getSearchAppearanceBreakdown failed:', err?.message, err?.stack);
            return null;
        }),
        getGenerativeAIPerformance(post.slug, gscDateRange).catch((err) => {
            console.error('[analytics] getGenerativeAIPerformance failed:', err?.message, err?.stack);
            return null;
        }),
        getSearchQueries(post.slug, gscDateRange).catch((err) => {
            console.error('[analytics] getSearchQueries failed:', err?.message, err?.stack);
            return [];
        }),
        getOutboundLinkClicksByUrl(post.slug, dateRange).catch((err) => {
            console.error('[analytics] getOutboundLinkClicksByUrl failed:', err?.message, err?.stack);
            return [];
        }),
        getOrRunAeoAuditForArticle(post.id, false).catch(() => null),
    ]);

    const views = pageviews?.reduce((s, r) => s + r.views, 0) ?? 0;
    const conversionRate =
        views > 0 && radarClicks != null
            ? Math.round((radarClicks / views) * 10000) / 100
            : null;

    // F-02: 등록 링크와 GA4 클릭수 LEFT JOIN (null-safe)
    const safeOutboundLinkClicks = outboundLinkClicks ?? [];
    const linkClickMap = new Map(safeOutboundLinkClicks.map((r) => [r.url, r.clicks]));
    const outboundLinkTable = registeredLinks.map((url) => {
        let domain = '';
        try { domain = new URL(url).hostname.replace(/^www\./, ''); } catch { domain = url; }
        return {
            url,
            domain,
            clicks: linkClickMap.get(url) ?? 0,
        };
    });
    // GA4에 기록된 링크 중 content에 없는 것도 추가 (삭제된 링크 이력 보존)
    for (const row of safeOutboundLinkClicks) {
        if (!outboundLinkTable.find((r) => r.url === row.url)) {
            outboundLinkTable.push({ ...row });
        }
    }
    outboundLinkTable.sort((a, b) => b.clicks - a.clicks);


    const linkedOrganizations = (post.organizations ?? [])
        .map((po) => po.organization)
        .filter(Boolean)
        .map((org) => ({
            id: org.id,
            name: org.company_name,
            slug: org.slug,
        }));

    return {
        post: {
            id: post.id,
            title: post.title,
            slug: post.slug,
            pageUrl,
            category: post.category?.name,
            region: post.region?.name,
        },
        linkedOrganizations,                // 연동된 조직 목록 (조직 애널리틱스 바로가기용)
        dateRange,
        summary: {
            views,
            impressions: gscPerf?.impressions ?? 0,
            radarClicks: radarClicks ?? null,
            outboundClicks: outboundClicks ?? null,
            conversionRate,
        },
        pageviews: pageviews ?? [],
        trafficSources,
        platformBreakdown: platformBreakdown ?? [],
        geography: geography ?? [],
        visitorAttributes,
        gsc: gscPerf,
        gscAppearance: gscAppearance ?? [],
        gscGenerativeAI,
        searchQueries: searchQueries ?? [],
        outboundLinkTable,                  // F-02: 링크별 클릭 상세
        aeoAudit: aeoAudit ?? null,
    };
}



// ── 기사 전환 퍼널 (B-01 수정: DB viewCount → GA4 pageviews) ─────
export async function getArticleFunnel(postId: number, periodDays: number | 'all' = 30) {
    await requireAdmin();
    const post = await prisma.magazinePost.findUnique({
        where: { id: postId },
        select: { slug: true },
    });
    const dateRange = buildDateRange(periodDays);
    const slug = post?.slug ?? String(postId);
    const [pvs, radarClicks] = await Promise.all([
        getArticlePageviews(slug, dateRange),
        getArticleEventCounts(slug, 'radar_profile_click', dateRange),
    ]);
    const views = pvs?.reduce((s, r) => s + r.views, 0) ?? 0;
    const radar = radarClicks ?? 0;
    return {
        views,
        radarClicks: radar,
        conversionRate: views > 0 ? Math.round((radar / views) * 10000) / 100 : 0,
    };
}

// ── 조직 프로필 애널리틱스 (F-08/F-13/F-02 포함, B-03 수정) ──────────
export async function getOrgAnalyticsSummary(orgId: number, periodDays: number | 'all' = 30) {
    await requireAdmin();
    const org = await prisma.organization.findUnique({
        where: { id: orgId },
        include: {
            region: true,
            magazinePosts: {
                include: {
                    magazinePost: { select: { id: true, title: true, slug: true, viewCount: true } },
                },
            },
        },
    });
    if (!org) return null;

    const dateRange = buildDateRange(periodDays);
    const orgIdentifier = org.slug || String(org.id);
    const pageUrl = `https://www.zinsight.co.kr/companies/${orgIdentifier}`;
    // 프로필 페이지만 집계 (slug 포함 조건이면 같은 slug가 들어간 기사 수치가 섞임)
    const profileScope = profilePageScope(org.slug, org.id);

    // F-02: 조직 등록 링크 수집 (company_url + backlinks JSON)
    const orgLinks: string[] = [];
    if (org.company_url) orgLinks.push(org.company_url);
    if (org.backlinks && Array.isArray(org.backlinks)) {
        for (const bl of org.backlinks as { title?: string; url?: string }[]) {
            if (bl.url && (bl.url.startsWith('http://') || bl.url.startsWith('https://'))) {
                orgLinks.push(bl.url);
            }
        }
    }

    // GA4 병렬 호출 (에러 격리)
    const [
        profileViews,
        outboundClicks,
        articleClicksFromProfile,
        geography,
        trafficSources,
        platformBreakdown,
        visitorAttributes,
        outboundLinkClicks,
        linkedArticlesWithClicks,
        searchQueries,
        aeoAudit,
    ] = await Promise.all([
        getArticlePageviews(profileScope, dateRange).catch((err) => {
            console.error('[analytics-org] getArticlePageviews failed:', err?.message, err?.stack);
            return null;
        }),
        getArticleEventCounts(profileScope, 'outbound_link_click', dateRange).catch((err) => {
            console.error('[analytics-org] outbound_link_click failed:', err?.message, err?.stack);
            return null;
        }),
        getArticleEventCounts(profileScope, 'magazine_article_click', dateRange).catch((err) => {
            console.error('[analytics-org] magazine_article_click failed:', err?.message, err?.stack);
            return null;
        }),
        getVisitorGeography(profileScope, dateRange).catch((err) => {
            console.error('[analytics-org] getVisitorGeography failed:', err?.message, err?.stack);
            return null;
        }),
        getTrafficSourceDetailed(profileScope, dateRange).catch((err) => {
            console.error('[analytics-org] getTrafficSourceDetailed failed:', err?.message, err?.stack);
            return [];
        }),
        getPlatformTrafficBreakdown(profileScope, dateRange).catch((err) => {
            console.error('[analytics-org] getPlatformTrafficBreakdown failed:', err?.message, err?.stack);
            return [];
        }),
        getVisitorAttributes(profileScope, dateRange).catch((err) => {
            console.error('[analytics-org] getVisitorAttributes failed:', err?.message, err?.stack);
            return { devices: [], hours: [], newVsReturning: [], browsers: [] };
        }),
        getOutboundLinkClicksByUrl(profileScope, dateRange).catch((err) => {
            console.error('[analytics-org] getOutboundLinkClicksByUrl failed:', err?.message, err?.stack);
            return [];
        }),
        (async () => {
            if (!org.magazinePosts || org.magazinePosts.length === 0) return [];
            const slugs = org.magazinePosts.map((mo: any) => mo.magazinePost.slug);
            const statsMap = await getBatchArticlesStats(slugs, dateRange);
            return org.magazinePosts.map((mo: any) => {
                const post = mo.magazinePost;
                const stats = statsMap.get(post.slug);
                return {
                    id: post.id,
                    title: post.title,
                    slug: post.slug,
                    viewCount: stats?.views ?? post.viewCount ?? 0,
                    inboundClicks: stats?.radarClicks ?? 0,
                };
            });
        })().catch((err) => {
            console.error('[analytics-org] linkedArticles failed:', err);
            return [];
        }),
        getSearchQueries(profileScope, buildGscDateRange(periodDays)).catch((err) => {
            console.error('[analytics-org] getSearchQueries failed:', err);
            return [];
        }),
        getOrRunAeoAuditForOrganization(org.id, false).catch(() => null),
    ]);

    const safeArticles = linkedArticlesWithClicks ?? [];
    const totalInboundFromArticles = safeArticles.reduce((sum, a) => sum + a.inboundClicks, 0);

    // F-02: 등록 링크와 GA4 클릭수 LEFT JOIN (null-safe)
    const safeOutboundLinkClicks = outboundLinkClicks ?? [];
    const linkClickMap = new Map(safeOutboundLinkClicks.map((r) => [r.url, r.clicks]));
    // 같은 주소가 대표 홈페이지·백링크에 겹쳐 있으면 한 줄로
    const outboundLinkTable = [...new Set(orgLinks)].map((url) => {
        let domain = '';
        try { domain = new URL(url).hostname.replace(/^www\./, ''); } catch { domain = url; }
        return { url, domain, clicks: linkClickMap.get(url) ?? 0 };
    });
    for (const row of safeOutboundLinkClicks) {
        if (!outboundLinkTable.find((r) => r.url === row.url)) {
            outboundLinkTable.push({ ...row });
        }
    }
    outboundLinkTable.sort((a, b) => b.clicks - a.clicks);


    return {
        org: {
            id: org.id,
            name: org.company_name,
            slug: org.slug,
            pageUrl,
            regionName: org.region?.name ?? null,
            isFeatured: org.is_featured ?? false,
        },
        dateRange,
        summary: {
            profileViews: profileViews?.reduce((s, r) => s + r.views, 0) ?? null,
            inboundFromArticles: totalInboundFromArticles,
            outboundClicks: outboundClicks ?? null,
            articleClicksFromProfile: articleClicksFromProfile ?? null,
        },
        pageviews: profileViews ?? [],
        geography: geography ?? [],
        trafficSources,
        platformBreakdown: platformBreakdown ?? [],
        visitorAttributes,
        searchQueries: searchQueries ?? [],
        outboundLinkTable,               // F-02: 링크별 클릭 상세
        linkedArticles: linkedArticlesWithClicks,
        aeoAudit: aeoAudit ?? null,
    };
}


// ── 리포트 스냅샷 저장 (F-11-A) ──────────────────────────────────
export async function saveAnalyticsReport({
    entityType,
    entityId,
    entityName,
    reportType,
    periodDays,
    dataSnapshot,
}: {
    entityType: 'article' | 'organization';
    entityId: number;
    entityName: string;
    reportType: 'simple' | 'detailed';
    periodDays: number;
    dataSnapshot: object;
}) {
    await requireAdmin();
    return prisma.analyticsReport.create({
        data: {
            entityType,
            entityId,
            entityName,
            reportType,
            periodDays,
            dataSnapshot,
        },
        select: { id: true },
    });
}

// ── 리포트 이력 조회 (F-11-A) ────────────────────────────────────
export async function getAnalyticsReports(options?: {
    entityType?: 'article' | 'organization';
    entityId?: number;
    limit?: number;
}) {
    await requireAdmin();
    return prisma.analyticsReport.findMany({
        where: {
            ...(options?.entityType ? { entityType: options.entityType } : {}),
            ...(options?.entityId ? { entityId: options.entityId } : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: options?.limit ?? 50,
        select: {
            id: true,
            entityType: true,
            entityId: true,
            entityName: true,
            reportType: true,
            periodDays: true,
            createdAt: true,
            // dataSnapshot은 기본적으로 제외 (목록 UI에서는 불필요)
        },
    });
}

// ── 리포트 스냅샷 단건 조회 (다시 보기용) ──────────────────────────
export async function getAnalyticsReportById(id: number) {
    await requireAdmin();
    return prisma.analyticsReport.findUnique({
        where: { id },
    });
}

// ── 관제 센터: 사이트 전체 유입 분석 (기간 선택) ─────────────────────
export async function getSiteTrafficAnalytics(periodDays: number | 'all' = 30) {
    await requireAdmin();
    const dateRange = buildDateRange(periodDays);
    const [platformBreakdown, realtimeOverview, ga4Data] = await Promise.all([
        getPlatformTrafficBreakdown(null, dateRange).catch(() => []),
        getRealtimeOverview().catch(() => null),
        getGlobalDashboardStats(dateRange).catch(() => null),
    ]);
    return {
        dateRange,
        platformBreakdown: platformBreakdown ?? [],
        realtimeOverview,
        summary: ga4Data?.summary ?? null,
        dailyData: ga4Data?.dailyData ?? [],
    };
}
