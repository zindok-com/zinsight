'use client';

import React from 'react';
import { ArticleBody } from '@/components/magazine/ArticleBody';
import { sponsoredBadgeLabel } from '@/config/site';

export interface MagazineFullPreviewProps {
    scrollAreaRef: React.RefObject<HTMLDivElement | null>;
    categoryLabel: string;
    categorySlug?: string | null;
    regionName?: string | null;
    /** 연관 조직이 있으면 공개 페이지 xl에서 오른쪽 프로필 패널(280px+간격) 때문에 본문이 776px로 좁아진다 */
    hasOrganizations?: boolean;
    formData: {
        title: string;
        authorName: string;
        thumbnailUrl: string;
        thumbnailAlt?: string;
        thumbnailCaption?: string;
        targetKeywords?: string;
        isPaid?: boolean;
        lead: string;
        bodies: Array<{ title: string; content: string }>;
        closing: string;
        closingHighlight?: boolean;
    };
}

/**
 * 관리자 미리보기 — 공개 기사 페이지(MagazinePostDetail)와 같은 폭·헤더·본문 렌더러(ArticleBody)를 쓴다.
 * 헤더·썸네일 클래스를 바꿀 때는 MagazinePostDetail도 같이 바꾼다.
 * 폭: 공개 페이지 본문 컨테이너(max-w-4xl, px-4 sm:px-6)와 같음 → 본문 최대 848px.
 *     연관 조직이 있으면 xl에서 776px(공개 페이지 xl 그리드의 본문 칸과 같음).
 */
export function MagazineFullPreview({
    scrollAreaRef,
    categoryLabel,
    categorySlug,
    regionName,
    hasOrganizations = false,
    formData,
}: MagazineFullPreviewProps) {
    const mainIndustry = formData.targetKeywords?.split(',')[0]?.trim() || '인사이트';

    return (
        <div ref={scrollAreaRef} className="lg:flex-1 lg:min-h-0 lg:h-full lg:overflow-y-auto lg:pb-4">
            {/* lg 미만: 편집 카드 안쪽 여백(p-6)을 상쇄해 휴대폰에서도 공개 페이지 본문 폭에 가깝게 */}
            <div className="-mx-6 lg:mx-0 bg-zi-surface text-zi-on-surface font-sans border-y lg:border lg:rounded-xl border-slate-200">
                <div className={`mx-auto max-w-4xl px-4 sm:px-6 py-5 sm:py-10 ${hasOrganizations ? 'xl:max-w-[824px]' : ''}`}>
                    {/* 기사 헤더 */}
                    <header className="mb-8 sm:mb-12">
                        <div className="hidden sm:flex flex-wrap items-center gap-2 mb-6">
                            <span className="text-xs font-bold uppercase tracking-wider text-zi-secondary bg-zi-surface-container-high px-3 py-1 rounded-full">
                                {categoryLabel}
                            </span>
                            <span className="text-xs font-bold text-zi-brand-hover uppercase tracking-wider bg-zi-chip px-3 py-1 rounded-full border border-zi-chip">
                                {mainIndustry}
                            </span>
                            {regionName && (
                                <span className="text-xs font-semibold text-zi-on-surface-variant bg-zi-surface px-3 py-1 rounded-full border border-zi-divider">
                                    {regionName}
                                </span>
                            )}
                            {formData.isPaid && (
                                <span className="text-[11px] font-bold uppercase tracking-wider text-zi-sponsor-foreground bg-zi-sponsor border border-zi-sponsor-foreground/20 px-2.5 py-1 rounded-full flex items-center gap-1">
                                    <span aria-hidden="true">✦</span>
                                    {sponsoredBadgeLabel(categorySlug)}
                                </span>
                            )}
                        </div>

                        <h1 className="font-h1 text-[22px] sm:text-[30px] lg:text-h1 text-zi-on-surface mb-4 sm:mb-6 leading-snug sm:leading-tight">
                            {formData.title || <span className="text-slate-300">제목이 여기에 표시됩니다</span>}
                        </h1>

                        <div className="flex items-center gap-2.5 sm:gap-4 text-xs sm:text-ui-label font-ui-label text-zi-outline">
                            <span>글 {formData.authorName || '진사이트 편집부'}</span>
                            <span>•</span>
                            <span>
                                {new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Seoul' })}
                            </span>
                        </div>
                    </header>

                    {/* 썸네일 이미지 (공개 페이지는 next/image fill + object-contain) */}
                    {formData.thumbnailUrl ? (
                        <figure className="mb-12 w-full">
                            <div className="aspect-[16/9] w-full bg-zi-tint border border-zi-divider/30 rounded-zi-card overflow-hidden relative shadow-sm">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={formData.thumbnailUrl}
                                    alt={formData.thumbnailAlt || formData.title}
                                    className="absolute inset-0 w-full h-full object-contain"
                                />
                            </div>
                            {formData.thumbnailCaption && (
                                <figcaption className="mt-2.5 text-center text-xs text-zi-text-meta font-medium">
                                    {formData.thumbnailCaption}
                                </figcaption>
                            )}
                        </figure>
                    ) : (
                        <div className="mb-12 w-full aspect-[16/9] bg-slate-100 rounded-zi-card flex flex-col items-center justify-center border-2 border-dashed border-slate-200 text-slate-400 text-sm">
                            <span>썸네일 이미지가 설정되지 않았습니다</span>
                        </div>
                    )}

                    {/* 본문 — 공개 페이지와 같은 렌더러. 링크는 편집 화면을 벗어나지 않게 모두 새 탭 */}
                    <ArticleBody
                        structured={{ lead: formData.lead, bodies: formData.bodies, closing: formData.closing, closingHighlight: !!formData.closingHighlight }}
                        sponsoredLinks={!!formData.isPaid}
                        forceNewTab
                    />
                </div>
            </div>
        </div>
    );
}
