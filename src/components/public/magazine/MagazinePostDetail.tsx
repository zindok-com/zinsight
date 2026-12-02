import Image from 'next/image';
import Link from 'next/link';
import { Building2, ArrowRight } from 'lucide-react';
import { PreferredSourceButton } from '@/components/public/magazine/PreferredSourceButton';
import { ArticleTracker } from '@/components/public/analytics/ArticleTracker';
import { serializeJsonLd } from '@/lib/site';
import { magazineCategoryLabel, siteConfig, sponsoredBadgeLabel } from '@/config/site';
import { ArticleBody, parseArticleContent } from '@/components/magazine/ArticleBody';

interface MagazinePostDetailProps {
    post: any;
    breadcrumb?: React.ReactNode;
    backLink: string;
    jsonLd: any;
}

export default function MagazinePostDetail({ post, breadcrumb, backLink, jsonLd }: MagazinePostDetailProps) {
    const categoryLabel = magazineCategoryLabel(post.category);
    const mainIndustry = post.targetKeywords 
        ? post.targetKeywords.split(',')[0].trim() 
        : (post.industries?.[0]?.industry?.name || '인사이트');

    const parsedContent = parseArticleContent(post.content);

    const tags = post.targetKeywords
        ? post.targetKeywords.split(',').map((t: string) => t.trim()).filter((t: string) => t !== '')
        : [];

    return (
        <div className="min-h-screen bg-zi-surface text-zi-on-surface pb-24 relative">
            {/* GA4 커스텀 이벤트 트래커 */}
            <ArticleTracker
                postId={post.id}
                slug={post.slug}
                category={post.category?.slug ?? 'unknown'}
                region={post.region?.slug ?? null}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
            />
            {/* 모바일 플로팅 프로필 버튼이 본문 마지막 내용을 가리지 않도록 하단 여백 확보 */}
            <div className={`mx-auto max-w-4xl xl:max-w-6xl px-4 sm:px-6 py-5 sm:py-10 ${post.organizations && post.organizations.length > 0 ? 'pb-24 sm:pb-24 xl:pb-10' : ''}`}>
                <div className={post.organizations && post.organizations.length > 0 ? "xl:grid xl:grid-cols-[1fr_280px] xl:gap-12 items-start xl:relative" : ""}>
                    {/* 메인 기사 영역 */}
                    <div className="min-w-0">
                        {/* 브레드크럼 (모바일 전용 노출, PC에서는 상단 서브네비바와 카테고리 배지가 있으므로 숨김) */}
                        {breadcrumb && (
                            <div className="mb-4 sm:hidden">
                                {breadcrumb}
                            </div>
                        )}

                        {/* 기사 헤더 */}
                        <header className="mb-8 sm:mb-12">
                            {/* 데스크톱 전용 배지 목록 (모바일에서는 브레드크럼이 카테고리/지역 역할을 하므로 숨김) */}
                            <div className="hidden sm:flex flex-wrap items-center gap-2 mb-6">
                                <span className="text-xs font-bold uppercase tracking-wider text-zi-secondary bg-zi-surface-container-high px-3 py-1 rounded-full">
                                    {categoryLabel}
                                </span>
                                <span className="text-xs font-bold text-zi-brand-hover uppercase tracking-wider bg-zi-chip px-3 py-1 rounded-full border border-zi-chip">
                                    {mainIndustry}
                                </span>
                                {post.region && (
                                    <span className="text-xs font-semibold text-zi-on-surface-variant bg-zi-surface px-3 py-1 rounded-full border border-zi-divider">
                                        {post.region.name}
                                    </span>
                                )}
                                {post.isPaid && (
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-zi-sponsor-foreground bg-zi-sponsor border border-zi-sponsor-foreground/20 px-2.5 py-1 rounded-full flex items-center gap-1">
                                        <span aria-hidden="true">✦</span>
                                        {sponsoredBadgeLabel(post.category?.slug)}
                                    </span>
                                )}
                            </div>

                            {/* 모바일 파트너 표시 (스폰서드 콘텐츠 법적 고지용) */}
                            {post.isPaid && (
                                <div className="sm:hidden mb-2.5">
                                    <span className="inline-flex text-[11px] font-bold uppercase tracking-wider text-zi-sponsor-foreground bg-zi-sponsor border border-zi-sponsor-foreground/20 px-2 py-0.5 rounded-full items-center gap-1">
                                        <span aria-hidden="true">✦</span>
                                        {sponsoredBadgeLabel(post.category?.slug)}
                                    </span>
                                </div>
                            )}

                            <h1 className="font-h1 text-[22px] sm:text-[30px] lg:text-h1 text-zi-on-surface mb-4 sm:mb-6 leading-snug sm:leading-tight">
                                {post.title}
                            </h1>

                            <div className="flex items-center gap-2.5 sm:gap-4 text-xs sm:text-ui-label font-ui-label text-zi-outline">
                                <span>글 {post.author?.name || post.authorName || '진사이트 편집부'}</span>
                                <span>•</span>
                                <time
                                    dateTime={(post.publishedAt || post.createdAt).toISOString()}
                                    itemProp="datePublished"
                                >
                                    {new Date(post.publishedAt || post.createdAt).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Seoul' })}
                                </time>
                            </div>

                            {/* Google 선호하는 출처 버튼 (제목/발행자 하단 배치) */}
                            <div className="mt-4 pt-3.5 border-t border-zi-divider/50">
                                <PreferredSourceButton />
                            </div>
                        </header>

                        {/* 썸네일 이미지 */}
                        {post.thumbnailUrl && (
                            <figure className="mb-12 w-full">
                                <div className="aspect-[16/9] w-full bg-zi-tint border border-zi-divider/30 rounded-zi-card overflow-hidden relative shadow-sm">
                                    <Image 
                                        src={post.thumbnailUrl} 
                                        alt={parsedContent?.thumbnailAlt || post.title}
                                        fill
                                        sizes="(max-width: 896px) 100vw, 896px"
                                        priority
                                        className="object-contain"
                                    />
                                </div>
                                {parsedContent?.thumbnailCaption && (
                                    <figcaption className="mt-2.5 text-center text-xs text-zi-text-meta font-medium">
                                        {parsedContent.thumbnailCaption}
                                    </figcaption>
                                )}
                            </figure>
                        )}

                        {/* 본문 콘텐츠 (관리자 미리보기와 같은 렌더러) */}
                        <ArticleBody
                            structured={parsedContent}
                            legacyContent={post.content}
                            sponsoredLinks={!!post.isPaid}
                        />

                        {/* 관련 태그 */}
                        {((tags && tags.length > 0) || post.organizations.length > 0) && (
                            <div className="mt-16 pt-8 border-t border-zi-divider flex flex-wrap gap-2">
                                {tags.map((tag: string, idx: number) => (
                                    <Link
                                        key={`tag-${idx}`}
                                        href={`/magazine/tags/${encodeURIComponent(tag)}`}
                                        className="px-3 py-1.5 bg-zi-surface-container-low text-zi-on-surface-variant hover:text-zi-brand hover:border-zi-brand/40 rounded-full text-[13px] font-medium border border-zi-divider/50 transition-colors"
                                    >
                                        # {tag}
                                    </Link>
                                ))}
                                {post.organizations.map((po: any) => (
                                    <Link
                                        key={`org-${po.organization.id}`}
                                        href={`/companies/${po.organization.slug || po.organization.id}`}
                                        className="px-3 py-1.5 bg-zi-chip text-zi-brand-hover hover:bg-zi-line rounded-full text-[13px] font-medium border border-zi-brand/30 transition-colors"
                                    >
                                        # {po.organization.company_name}
                                    </Link>
                                ))}
                            </div>
                        )}



                        {/* ── 에디터 섹션 ── */}
                        {(post.author || post.authorName) && (() => {
                            const authorName = post.author?.name || post.authorName || '진사이트 편집부';
                            const authorSlug = post.author?.slug;
                            const avatarUrl  = post.author?.avatarUrl;
                            const bio        = post.author?.bio;
                            const initials   = authorName.slice(0, 2).toUpperCase();

                            const card = (
                                <div className="flex items-start gap-5">
                                    {/* 아바타 */}
                                    {avatarUrl ? (
                                        <img
                                            src={avatarUrl}
                                            alt={authorName}
                                            className="w-16 h-16 rounded-full object-cover shrink-0 border-2 border-white shadow-md"
                                        />
                                    ) : (
                                        <div className="w-16 h-16 rounded-full bg-zi-chip flex items-center justify-center shrink-0 border-2 border-white shadow-md">
                                            <span className="text-lg font-bold text-zi-brand">{initials}</span>
                                        </div>
                                    )}
                                    {/* 텍스트 */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="text-[11px] font-bold uppercase tracking-widest text-zi-text-meta">에디터</span>
                                        </div>
                                        <p className="mt-0.5 font-bold text-zi-text text-base leading-snug">{authorName}</p>
                                        {bio && (
                                            <p className="mt-1.5 text-[13px] text-zi-text-meta leading-relaxed line-clamp-3">{bio}</p>
                                        )}
                                        {authorSlug && (
                                            <Link
                                                href={`/author/${authorSlug}`}
                                                className="inline-flex items-center gap-1 mt-2.5 text-[12px] font-bold text-zi-brand hover:text-zi-text transition-colors"
                                            >
                                                에디터 프로필 보기 →
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            );

                            return (
                                <div className="mt-12 pt-8 border-t border-zi-divider">
                                    <div className="p-5 sm:p-6 bg-zi-tint border border-zi-line rounded-2xl shadow-sm">
                                        {card}
                                    </div>
                                </div>
                            );
                        })()}

                        {/* isPaid 기사 하단 편집 독립성 고지 */}

                        {post.isPaid && (
                            <p className="mt-8 text-[11px] text-zi-outline leading-relaxed border-t border-zi-divider pt-5 italic">
                                {post.category?.slug === 'edu-collab'
                                    ? '본 콘텐츠는 진사이트와 협력 관계에 있는 기관의 의뢰로 제작된 콘텐츠입니다. 콘텐츠의 편집 방향과 서술 방식은 진사이트 편집부가 독립적으로 결정합니다.'
                                    : `이 기사는 기업의 의뢰로 제작한 ${siteConfig.sponsorship.name}입니다. 기사의 구성과 표현은 진사이트 편집부가 정했습니다.`
                                }
                            </p>
                        )}
                    </div>

                    {/* 우측 고정(Sticky/Floating) 조직 프로필 바로가기 위젯 (데스크톱 xl 이상) */}
                    {post.organizations && post.organizations.length > 0 && (
                        <aside className="hidden xl:block sticky top-[35vh] space-y-4 self-start">
                            <div className="p-5 bg-white/95 backdrop-blur-md border border-zi-line shadow-xl rounded-2xl">
                                <div className="flex items-center gap-2 pb-3 mb-4 border-b border-zi-line text-xs font-bold text-zi-text-meta uppercase tracking-wider">
                                    <Building2 className="w-4 h-4 text-zi-brand" />
                                    <span>연관 조직 프로필</span>
                                </div>
                                <div className="space-y-5">
                                    {post.organizations.map((po: any) => (
                                        <div key={po.organization.id} className="group flex flex-col gap-3">
                                            {/* 조직명 + 유형 배지 */}
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-bold text-sm text-zi-text group-hover:text-zi-brand transition-colors line-clamp-1">
                                                    {po.organization.company_name}
                                                </span>
                                                {po.organization.entity_type && (
                                                    <span className="text-[11px] font-semibold px-2 py-0.5 bg-zi-tint text-zi-text-sub rounded shrink-0">
                                                        {po.organization.entity_type}
                                                    </span>
                                                )}
                                            </div>
                                            {/* 비즈니스 요약 */}
                                            {po.organization.business_summary && (
                                                <p className="text-xs text-zi-text-meta line-clamp-2 leading-relaxed">
                                                    {po.organization.business_summary}
                                                </p>
                                            )}
                                            {/* 설명 문구 */}
                                            <p className="text-[11px] text-zi-text-meta leading-snug">
                                                사업 소개와 관련 기사를 기업 프로필에서 볼 수 있습니다.
                                            </p>
                                            {/* CTA 버튼 */}
                                            <Link
                                                href={`/companies/${po.organization.slug || po.organization.id}`}
                                                className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 bg-zi-brand hover:bg-zi-brand-hover text-white rounded-xl text-xs font-bold transition-all shadow-md hover:shadow-zi-brand/20 active:scale-[0.98]"
                                            >
                                                <span>기업 프로필 보기</span>
                                                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                                            </Link>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </aside>
                    )}
                </div>
            </div>

            {/* 모바일/태블릿 플로팅 퀵 버튼 (<xl) */}
            {post.organizations && post.organizations.length > 0 && (
                <div className="xl:hidden fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom))] right-4 sm:right-6 z-40 max-w-[calc(100vw-2rem)]">
                    <Link
                        href={`/companies/${post.organizations[0].organization.slug || post.organizations[0].organization.id}`}
                        className="flex min-h-11 items-center gap-2 px-4 py-3 bg-zi-brand text-white font-bold text-xs rounded-full shadow-2xl hover:bg-zi-brand-hover active:scale-95 transition-all border border-zi-brand"
                    >
                        <Building2 className="w-4 h-4 shrink-0" />
                        <span className="truncate">{post.organizations[0].organization.company_name} 프로필 →</span>
                    </Link>
                </div>
            )}
        </div>
    );
}
