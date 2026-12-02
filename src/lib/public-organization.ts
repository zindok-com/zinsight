import type { Prisma } from '@prisma/client';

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
