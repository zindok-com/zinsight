'use server';

import { prisma } from '@/lib/db';
import { getMagazinePostPath, ZINSIGHT_NEWS_CATEGORY } from '@/lib/site';
import { sponsoredBadgeLabel } from '@/config/site';

/** 메인 톱기사 1편 + 주요 기사 4편 */
const HOME_TOP_COUNT = 5;
/** 메인 최신 기사 수 */
const HOME_LATEST_COUNT = 8;

export async function getPublicMagazinePosts(keyword?: string, options: { excludeNews?: boolean } = {}) {
    const where: any = { 
        status: 'PUBLISHED',
        deletedAt: null
    };
    if (options.excludeNews) {
        where.category = { slug: { not: ZINSIGHT_NEWS_CATEGORY } };
    }

    if (keyword) {
        where.OR = [
            { title: { contains: keyword } },
            { targetKeywords: { contains: keyword } },
            { content: { contains: keyword } }
        ];
    }

    return await prisma.magazinePost.findMany({
        where,
        include: {
            category: true,
            organizations: {
                include: {
                    organization: true
                }
            },
            author: true,
            region: true
        },
        orderBy: [
            { publishedAt: 'desc' },
            { createdAt: 'desc' }
        ]
    });
}

/**
 * 메인 지면 기사. 진사이트 소식 분류는 제외
 * - top: 톱기사·주요 기사. 관리자 '홈 노출'(isInHomeSection) 체크 기사 먼저, 그다음 최신순
 * - latest: top에 없는 기사를 최신순으로
 */
export async function getHomeFrontPosts() {
    const where = {
        status: 'PUBLISHED',
        deletedAt: null,
        category: { slug: { not: ZINSIGHT_NEWS_CATEGORY } },
    };
    const select = {
        id: true,
        title: true,
        summary: true,
        slug: true,
        thumbnailUrl: true,
        isPaid: true,
        authorName: true,
        publishedAt: true,
        createdAt: true,
        category: { select: { name: true, slug: true, isLocal: true } },
        region: { select: { name: true, slug: true } },
        author: { select: { name: true } },
    };

    const topRows = await prisma.magazinePost.findMany({
        where,
        select,
        orderBy: [{ isInHomeSection: 'desc' }, { publishedAt: 'desc' }, { createdAt: 'desc' }],
        take: HOME_TOP_COUNT,
    });
    const latestRows = await prisma.magazinePost.findMany({
        where: { ...where, id: { notIn: topRows.map((post) => post.id) } },
        select,
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        take: HOME_LATEST_COUNT,
    });

    const toFrontPost = (post: (typeof topRows)[number]) => ({
        id: post.id,
        title: post.title,
        // 요약의 강조 표시(**글자**, **{글자}**)는 지면에서 글자만 남김
        summary: post.summary?.replace(/\*\*\{?(.*?)\}?\*\*/g, '$1') ?? null,
        href: getMagazinePostPath(post),
        thumbnailUrl: post.thumbnailUrl,
        categoryName: post.category.name,
        regionName: post.region?.name ?? null,
        /** 후원 기사 배지 ('협찬'·'협력 기관'), 아니면 null */
        sponsoredBadge: post.isPaid ? sponsoredBadgeLabel(post.category.slug) : null,
        authorName: post.author?.name || post.authorName || '진사이트 편집부',
        date: post.publishedAt ?? post.createdAt,
    });

    return { top: topRows.map(toFrontPost), latest: latestRows.map(toFrontPost) };
}

/** slug별 공개 기사 주소 (/about 걸어온 길 링크용). 없거나 비공개인 slug는 빠짐 */
export async function getPublishedPostPaths(slugs: string[]): Promise<Record<string, string>> {
    if (slugs.length === 0) return {};
    try {
        const rows = await prisma.magazinePost.findMany({
            where: { slug: { in: slugs }, status: 'PUBLISHED', deletedAt: null },
            select: { slug: true, category: { select: { isLocal: true } }, region: { select: { slug: true } } },
        });
        return Object.fromEntries(rows.map((r) => [r.slug, getMagazinePostPath(r)]));
    } catch {
        return {};
    }
}

/** 진사이트 소식 목록 (/magazine/news). 기사 주소는 /magazine/tech-marketing/{slug} 그대로 */
export async function getZinsightNewsPosts() {
    return await prisma.magazinePost.findMany({
        where: { 
            status: 'PUBLISHED',
            deletedAt: null,
            category: { slug: ZINSIGHT_NEWS_CATEGORY }
        },
        include: {
            category: true,
            region: true,
            author: true
        },
        orderBy: [
            { publishedAt: 'desc' },
            { createdAt: 'desc' }
        ]
    });
}

export async function getLocalPosts(regionSlug?: string) {
    const whereClause: any = {
        status: 'PUBLISHED',
        deletedAt: null,
        category: {
            slug: {
                in: ['spotlight', 'briefing', 'edu-collab']
            }
        }
    };

    if (regionSlug) {
        whereClause.region = {
            slug: regionSlug
        };
    }

    return await prisma.magazinePost.findMany({
        where: whereClause,
        include: {
            category: true,
            organizations: {
                include: {
                    organization: true
                }
            },
            author: true,
            region: true
        },
        orderBy: [
            { publishedAt: 'desc' },
            { createdAt: 'desc' }
        ]
    });
}

export async function getRegions() {
    try {
        return await prisma.region.findMany({
            where: { isActive: true },
            orderBy: { name: 'asc' }
        });
    } catch (error) {
        console.error('[getRegions] Failed to query regions:', error);
        return [];
    }
}

