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
 * 운영 지역 표기 '안양·광명·의왕': 활성 지역(regions.is_active)의 짧은 이름을 등록 순(id)으로 잇는다.
 * 하드코딩하지 않고 지역을 켜고 끄면 목록 제목·설명이 따라 바뀐다. 조회 실패 시 config의 serviceAreas
 */
export const getServiceAreaLabel = cache(async (fallback: string): Promise<string> => {
    try {
        const regions = await prisma.region.findMany({
            where: { isActive: true },
            select: { name: true },
            orderBy: { id: 'asc' },
        });
        const label = regions.map((r) => shortRegionName(r.name)).filter(Boolean).join('·');
        return label || fallback;
    } catch {
        return fallback;
    }
});
