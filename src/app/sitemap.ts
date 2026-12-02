import { MetadataRoute } from 'next';
import { prisma } from '@/lib/db';
import { getMagazinePostPath } from '@/lib/site';
import { isPagePublished } from '@/config/site';
import { PUBLIC_ORGANIZATION_WHERE, publicOrganizationPath } from '@/lib/public-organization';

// sitemap 자체도 1시간마다 재생성
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const domain = "www.zinsight.co.kr"; // fallback 수정
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || `https://${domain}`;

    // Static routes
    const staticRoutes: MetadataRoute.Sitemap = [
        {
            url: `${baseUrl}`,
            lastModified: new Date(),
            changeFrequency: 'daily',
            priority: 1.0,
        },
        {
            url: `${baseUrl}/magazine`,
            lastModified: new Date(),
            changeFrequency: 'daily',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/companies`,
            lastModified: new Date(),
            changeFrequency: 'daily',
            priority: 0.9,
        },
        // /magazine/tech-marketing·/magazine/local 목록은 /magazine으로 301 (사이트맵 제외)
        {
            url: `${baseUrl}/magazine/news`,
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.5,
        },
    ];

    // 새 페이지(/about, /services)는 공개(src/config/site.ts pages.*.published) 후에만 포함
    for (const page of ['about', 'services'] as const) {
        if (isPagePublished(page)) {
            staticRoutes.push({
                url: `${baseUrl}/${page}`,
                lastModified: new Date(),
                changeFrequency: 'monthly',
                priority: 0.6,
            });
        }
    }

    let magazineRoutes: MetadataRoute.Sitemap = [];
    let regionRoutes: MetadataRoute.Sitemap = [];
    
    try {
        // Fetch active regions for sitemap inclusion
        const regions = await prisma.region.findMany({
            where: { isActive: true },
            select: { slug: true, updatedAt: true }
        });

        regionRoutes = regions.map((reg) => ({
            url: `${baseUrl}/magazine/local/${reg.slug}`,
            lastModified: reg.updatedAt,
            changeFrequency: 'daily' as const,
            priority: 0.8,
        }));

        const magazinePosts = await prisma.magazinePost.findMany({
            where: {
                status: 'PUBLISHED',
                deletedAt: null,
            },
            select: {
                slug: true,
                updatedAt: true,
                createdAt: true,
                publishedAt: true,
                category: {
                    select: { isLocal: true }
                },
                region: {
                    select: { slug: true }
                }
            },
            orderBy: [
                { publishedAt: 'desc' },
                { updatedAt: 'desc' },
            ],
        });

        magazineRoutes = magazinePosts.map((post) => {
            const path = getMagazinePostPath(post);
            return {
                url: `${baseUrl}${path}`,
                lastModified: post.updatedAt || post.publishedAt || post.createdAt,
                changeFrequency: 'weekly' as const,
                priority: 0.7,
            };
        });

        // 공개 기업 프로필과 같은 조회 조건(PUBLIC_ORGANIZATION_WHERE)·같은 주소 규칙
        const organizations = await prisma.organization.findMany({
            where: PUBLIC_ORGANIZATION_WHERE,
            select: { id: true, slug: true, updated_at: true },
            orderBy: { updated_at: 'desc' }
        });

        const orgRoutes: MetadataRoute.Sitemap = organizations.map((org) => ({
            url: `${baseUrl}${publicOrganizationPath(org)}`,
            lastModified: org.updated_at,
            changeFrequency: 'weekly' as const,
            priority: 0.6,
        }));

        // 발행 기사가 있는 필진 프로필 (/author로 통합된 정규 경로)
        const authors = await prisma.author.findMany({
            where: { posts: { some: { status: 'PUBLISHED', deletedAt: null } } },
            select: { slug: true, updatedAt: true },
        });
        const authorRoutes: MetadataRoute.Sitemap = authors.map((author) => ({
            url: `${baseUrl}/author/${author.slug}`,
            lastModified: author.updatedAt,
            changeFrequency: 'monthly' as const,
            priority: 0.4,
        }));

        return [...staticRoutes, ...regionRoutes, ...magazineRoutes, ...orgRoutes, ...authorRoutes];
    } catch (error) {
        console.error('[sitemap] DB 조회 실패, 기본 목록으로 진행:', error);
    }

    return [...staticRoutes, ...regionRoutes, ...magazineRoutes];
}
