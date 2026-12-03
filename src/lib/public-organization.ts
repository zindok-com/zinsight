import { cache } from 'react';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { shortRegionName } from '@/lib/company-profile-meta';

/**
 * 공개 기업 프로필(/companies/[slug])로 보여 주는 조직의 조회 조건.
 * 상세 조회(getRadarCompanyDetail)와 sitemap이 같은 값을 쓴다 — 공개 조건을 바꿀 때는 여기만 고친다.
 * 현재 Organization에는 공개·숨김 필드가 없어 등록된 조직 전체가 공개 대상이다.
 */
export const PUBLIC_ORGANIZATION_WHERE: Prisma.OrganizationWhereInput = {};

/** 공개 프로필 주소 경로: slug가 있으면 slug, 없으면 id (상세 페이지는 id로 들어오면 slug로 301) */
export function publicOrganizationPath(org: { id: number; slug: string | null }): string {
    return `/companies/${org.slug || org.id}`;
}

/**
 * 운영 지역 표기 '안양·의왕': 공개 조직이 1곳 이상인 활성 지역의 짧은 이름을 공개 조직 수 많은 순(같으면 등록 순)으로 잇는다.
 * 조직이 0곳인 지역은 뺀다. 조회 실패·결과 없음이면 config의 serviceAreas
 */
export const getServiceAreaLabel = cache(async (fallback: string): Promise<string> => {
    try {
        const [counts, regions] = await Promise.all([
            prisma.organization.groupBy({ by: ['region_id'], where: PUBLIC_ORGANIZATION_WHERE, _count: { _all: true } }),
            prisma.region.findMany({ where: { isActive: true }, select: { id: true, name: true } }),
        ]);
        const countOf = new Map(counts.map((c) => [c.region_id, c._count._all]));
        const label = regions
            .map((r) => ({ ...r, n: countOf.get(r.id) ?? 0 }))
            .filter((r) => r.n > 0)
            .sort((a, b) => b.n - a.n || a.id - b.id)
            .map((r) => shortRegionName(r.name))
            .filter(Boolean)
            .join('·');
        return label || fallback;
    } catch {
        return fallback;
    }
});
