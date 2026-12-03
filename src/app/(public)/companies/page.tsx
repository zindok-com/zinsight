import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import {
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';
import {
    getRadarRegions,
    getRadarTotalStats,
    getRadarCompanies,
    getRadarEntityTypes,
} from '@/actions/company-profile-actions';
import { RadarSearchBar } from '@/components/public/company-profile/RadarSearchBar';
import { RadarCompanyList } from '@/components/public/company-profile/RadarCompanyList';
// import { AeoLeadMagnetBanner } from '@/components/public/aeo/AeoLeadMagnetBanner';
import { buildSocialMetadata } from '@/lib/site';
import { getServiceAreaLabel } from '@/lib/public-organization';
import { siteConfig } from '@/config/site';
import { parseRadarSort } from '@/lib/radar';

// 등록 조직이 이 수 이하이면 정렬 UI를 숨김 (한 화면에 다 보여 정렬 효용이 낮음)
const SORT_UI_MIN_COMPANIES = 12;

// 검색/필터 파라미터가 없는 기본 페이지는 1시간 캐시, 파라미터가 있으면 동적 렌더링
export const revalidate = 3600;

interface PageParams {
    regionId?: string;
    entityType?: string;
    q?: string;
    page?: string;
    sort?: string;
}

export async function generateMetadata({
    searchParams,
}: {
    searchParams: Promise<PageParams>;
}): Promise<Metadata> {
    const params = await searchParams;
    const query = params.q?.trim();
    const baseUrl = 'https://www.zinsight.co.kr';
    const baseCanonical = `${baseUrl}/companies`;

    if (query) {
        const title = `"${query}" 관련 기업 프로필`;
        const description = `진사이트 기업 프로필에서 "${query}"와 관련된 지역 기업 프로필을 모았습니다.`;
        return {
            title,
            description,
            alternates: {
                canonical: baseCanonical,
            },
            // 기업 키워드 대부분이 한 기업에만 쓰여 검색 결과가 기업 프로필과 사실상 중복 → 색인은 막고 링크는 따라가게 함
            robots: { index: false, follow: true },
            ...buildSocialMetadata({ title, description, path: `/companies?q=${encodeURIComponent(query)}` }),
        };
    }

    // 목록 제목(=화면 h1)·설명은 src/config/site.ts radarList. 지역 표기는 공개 조직이 있는 지역을 조직 수 많은 순으로
    const areas = await getServiceAreaLabel(siteConfig.identity.serviceAreas);
    const title = siteConfig.radarList.title(areas);
    const description = siteConfig.radarList.description(areas);
    return {
        title,
        description,
        alternates: {
            canonical: baseCanonical,
        },
        ...buildSocialMetadata({ title, description, path: '/companies' }),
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
}

export default async function CompaniesPage({
    searchParams,
}: {
    searchParams: Promise<PageParams>;
}) {
    const params = await searchParams;
    const selectedRegionId = params.regionId ? parseInt(params.regionId) : undefined;
    const selectedEntityType = params.entityType;
    const searchQuery = params.q;
    const currentPage = params.page ? parseInt(params.page) : 1;
    const sort = parseRadarSort(params.sort);
    const pageSize = 30;

    const isInitialState = !selectedRegionId && !selectedEntityType && !searchQuery;

    // 데이터 페칭
    const [regions, totalStats, entityTypes, { companies, total, totalPages }, areas] = await Promise.all([
        getRadarRegions(),
        getRadarTotalStats(),
        getRadarEntityTypes(),
        getRadarCompanies(
            {
                regionId: selectedRegionId,
                entityType: selectedEntityType,
                searchQuery,
                sort,
            },
            currentPage,
            pageSize
        ),
        getServiceAreaLabel(siteConfig.identity.serviceAreas),
    ]);

    return (
        <div className="min-h-screen bg-zi-surface text-zi-on-surface">
            {/* ─────────────────────────────── */}
            {/* 페이지 헤더 */}
            {/* ─────────────────────────────── */}
            <div className="mx-auto max-w-zi-container px-4 sm:px-6 py-6 sm:py-8">

                {/* ── 무료 AEO 'Answer Index' AI 인용 지수 진단 리드 마그넷 배너 ── */}
                {/* <AeoLeadMagnetBanner /> (실사이트 임시 숨김 처리) */}

                {/* ── 통합 검색 및 필터 섹션 ── */}
                <RadarSearchBar
                    regions={regions}
                    entityTypes={entityTypes}
                    currentRegionId={selectedRegionId}
                    currentEntityType={selectedEntityType}
                    currentQuery={searchQuery}
                    currentSort={sort}
                    total={total}
                    showSort={totalStats.totalCompanies > SORT_UI_MIN_COMPANIES}
                    heading={siteConfig.radarList.title(areas)}
                    intro={siteConfig.radarList.description(areas)}
                />

                {/* ── 조직 목록 카드 리스트 (클라이언트 컴포넌트) ── */}
                <RadarCompanyList companies={companies} isInitialState={isInitialState} />

                {/* 페이지네이션 */}
                {totalPages > 1 && (
                    <div className="mt-12 flex items-center justify-center">
                        <div className="inline-flex items-center p-1.5 bg-white border border-zi-line rounded-full shadow-sm">
                            {/* 이전 버튼 */}
                            {currentPage > 1 ? (
                                <Link
                                    href={buildPageHref(params, currentPage - 1)}
                                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-semibold text-zi-text-sub hover:bg-zi-tint hover:text-zi-brand transition-colors"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                    <span>이전</span>
                                </Link>
                            ) : (
                                <div className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-semibold text-slate-300 cursor-not-allowed">
                                    <ChevronLeft className="w-4 h-4" />
                                    <span>이전</span>
                                </div>
                            )}

                            {/* 페이지 인디케이터 */}
                            <div className="flex items-center justify-center px-4">
                                <span className="px-3 py-1 rounded-full bg-zi-chip text-zi-brand-hover text-[13px] font-extrabold shadow-inner border border-zi-chip">
                                    {currentPage}
                                </span>
                                <span className="mx-2 text-slate-300">/</span>
                                <span className="text-[13px] font-bold text-zi-text-meta">
                                    {Math.max(totalPages, 1)}
                                </span>
                            </div>

                            {/* 다음 버튼 */}
                            {currentPage < totalPages ? (
                                <Link
                                    href={buildPageHref(params, currentPage + 1)}
                                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-semibold text-white bg-zi-brand hover:bg-zi-brand-hover shadow-md shadow-zi-brand/20 transition-all active:scale-95"
                                >
                                    <span>다음 페이지</span>
                                    <ChevronRight className="w-4 h-4" />
                                </Link>
                            ) : (
                                <div className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-semibold text-slate-300 cursor-not-allowed">
                                    <span>다음 페이지</span>
                                    <ChevronRight className="w-4 h-4" />
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────
// 헬퍼 함수
// ─────────────────────────────────────────────

function buildPageHref(params: PageParams, page: number): string {
    const sp = new URLSearchParams();
    if (params.regionId) sp.set('regionId', params.regionId);
    if (params.entityType) sp.set('entityType', params.entityType);
    if (params.q) sp.set('q', params.q);
    if (params.sort && params.sort !== 'recent') sp.set('sort', params.sort);
    sp.set('page', String(page));
    return `/companies?${sp.toString()}`;
}
