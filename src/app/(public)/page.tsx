import type { Metadata } from 'next';
import { getRadarCompanies } from '@/actions/company-profile-actions';
import { getHomeFrontPosts, getRegions } from '@/actions/public/magazine-actions';
import { HomeFrontPage } from '@/components/public/home/HomeFrontPage';
import { buildSiteOrganizationJsonLd, serializeJsonLd, SITE_BASE_URL, SITE_DESCRIPTION, SITE_NAME, SITE_ORGANIZATION_ID, SITE_WEBSITE_ID } from '@/lib/site';
import { buildListTagline } from '@/lib/radar';
import { siteConfig } from '@/config/site';

export const revalidate = 3600; // 1시간마다 ISR 재생성 (force-dynamic 제거 → 구글봇이 안정적으로 캐시된 HTML 수집 가능)

export const metadata: Metadata = {
    title: { absolute: siteConfig.identity.defaultTitle },
    description: SITE_DESCRIPTION,
    alternates: {
        canonical: SITE_BASE_URL,
    },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
        },
    },
};

export default async function PublicHomePage() {
    // 홈 페이지에 필요한 데이터를 병렬로 조회
    const [{ companies }, { top, latest }, regions] = await Promise.all([
        getRadarCompanies({}, 1, 8),
        getHomeFrontPosts(),
        getRegions(),
    ]);

    // 한 줄 소개가 비어 있으면 기업 목록과 같이 개요 첫 문장을 쓴다
    const homeCompanies = companies.map((c) => ({
        id: c.id,
        company_name: c.company_name,
        slug: c.slug,
        logo_url: c.logo_url,
        tagline: buildListTagline(c.company_name, c.tagline, c.business_summary),
        region: c.region,
    }));

    // WebSite + Organization + Navigation JSON-LD 구조화 데이터
    const jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
            buildSiteOrganizationJsonLd(),
            {
                '@type': 'WebSite',
                '@id': SITE_WEBSITE_ID,
                'url': SITE_BASE_URL,
                'name': SITE_NAME,
                'alternateName': [siteConfig.brand.alternateName],
                'description': SITE_DESCRIPTION,
                'inLanguage': 'ko-KR',
                'publisher': {
                    '@id': SITE_ORGANIZATION_ID,
                },
                'potentialAction': {
                    '@type': 'SearchAction',
                    'target': 'https://www.zinsight.co.kr/companies?q={search_term_string}',
                    'query-input': 'required name=search_term_string',
                },
            },
            {
                '@type': 'SiteNavigationElement',
                '@id': 'https://www.zinsight.co.kr/#nav-magazine',
                'name': '매거진',
                'url': 'https://www.zinsight.co.kr/magazine',
            },
            {
                '@type': 'SiteNavigationElement',
                '@id': 'https://www.zinsight.co.kr/#nav-radar',
                'name': '기업 프로필',
                'url': 'https://www.zinsight.co.kr/companies',
            },
        ],
    };

    return (
        <>
            {/* JSON-LD 구조화 데이터 */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
            />
            <HomeFrontPage top={top} latest={latest} regions={regions} companies={homeCompanies} />
        </>
    );
}
