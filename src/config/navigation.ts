import { isExternalHref, isPagePublished, siteConfig } from '@/config/site';
import { shortRegionName } from '@/lib/company-profile-meta';

/**
 * 헤더·푸터 메뉴 정의. 노출 여부는 src/config/site.ts 값(nav·pages·contact)을 따릅니다.
 */

export interface NavLink {
    label: string;
    href: string;
    external: boolean;
}

/**
 * 머리글 메뉴. 문구와 순서는 여기서만 바꾼다. 기사 묶음과 기업 묶음 사이에 세로선이 들어간다.
 * 지역은 공개 기사가 있는 활성 지역(공개 레이아웃에서 조회)을 짧은 이름(안양)으로 붙임. 진사이트 소식·기업 등록·제휴 문의는 푸터에만
 */
export function getMainMenu(regions: Array<{ name: string; slug: string }>): { articles: NavLink[]; companies: NavLink[] } {
    return {
        articles: [
            { label: '전체 기사', href: '/magazine', external: false },
            ...regions.map((r) => ({ label: shortRegionName(r.name), href: `/magazine/local/${r.slug}`, external: false })),
        ],
        companies: [{ label: '기업 프로필', href: '/companies', external: false }],
    };
}

/** 푸터 '진사이트 소식' (공지성 분류, 상단 메뉴에는 넣지 않음) */
export const ZINSIGHT_NEWS_LINK: NavLink = { label: '진사이트 소식', href: '/magazine/news', external: false };

/** 푸터 '기업 등록·제휴 문의' (/services) */
export function getContactLink(): NavLink {
    const { label, href } = siteConfig.contact;
    return { label, href, external: isExternalHref(href) };
}

/** 푸터 '진사이트 소개': 공개 전에는 운영사 홈페이지로 */
export function getAboutLink(): NavLink {
    if (isPagePublished('about')) return { label: '진사이트 소개', href: '/about', external: false };
    return { label: '진사이트 소개', href: siteConfig.company.homepage, external: true };
}
