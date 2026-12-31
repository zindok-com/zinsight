import Image from 'next/image';
import Link from 'next/link';
import { Building2, ChevronRight } from 'lucide-react';
import type { getHomeFrontPosts } from '@/actions/public/magazine-actions';
import { siteConfig } from '@/config/site';
import { DisclosureBadge } from '@/components/magazine/DisclosureBadge';
import { cardImageSrc } from '@/lib/image-variants';
import { cn } from '@/lib/utils';

type FrontPost = Awaited<ReturnType<typeof getHomeFrontPosts>>['top'][number];

interface HomeFrontPageProps {
    /** 첫 기사가 톱기사, 나머지가 주요 기사 (관리자 헤드라인 설정 순서) */
    top: FrontPost[];
    latest: FrontPost[];
    companies: Array<{
        id: number;
        company_name: string;
        slug: string | null;
        logo_url?: string | null;
        tagline?: string | null;
        region: { name: string } | null;
    }>;
}

/** 톱기사 옆에 사진과 함께 두는 주요 기사 수. 나머지 주요 기사는 최신 기사에 날짜순으로 섞는다 */
const SIDE_COUNT = 2;
/** 최신 기사에서 PC 폭일 때 큰 사진으로 보이는 첫 줄 수 */
const LARGE_COUNT = 3;

/** 메인 지면: 주요 기사 | 톱기사 | 기업 프로필 → 최신 기사 3단 */
export function HomeFrontPage({ top, latest, companies }: HomeFrontPageProps) {
    const [lead, ...headlines] = top;
    const side = headlines.slice(0, SIDE_COUNT);
    const recent = [...headlines.slice(SIDE_COUNT), ...latest]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return (
        <div className="bg-white text-zi-text">
            <div className="mx-auto max-w-zi-container px-4 pb-14 sm:px-6 sm:pb-20">
                <h1 className="sr-only">{siteConfig.brand.name} · 지역 기업을 취재하고 소개하는 기업 미디어</h1>

                {!lead ? (
                    <p className="py-24 text-center text-zi-text-sub">새 기사를 준비하고 있습니다.</p>
                ) : (
                    <div className="grid grid-cols-1 gap-8 py-4 sm:py-7 lg:grid-cols-[minmax(0,17fr)_minmax(0,38fr)_minmax(0,18fr)]">
                        {/* 톱기사 (좁은 화면에서는 맨 위) */}
                        <article className="lg:order-2 lg:text-center">
                            <Link href={lead.href} className="group block">
                                <Thumbnail post={lead} priority sizes="(max-width: 1024px) 100vw, 640px" className="aspect-video" />
                                <PostLabel post={lead} className="mt-3.5 lg:justify-center" />
                                <h2 className="mt-1.5 text-[25px] font-bold leading-[1.38] tracking-[-0.03em] transition-colors break-keep [text-wrap:balance] group-hover:text-zi-brand sm:text-[32px] lg:text-[34px] xl:text-[38px]">
                                    {keepHyphenated(lead.title)}
                                </h2>
                                {lead.summary && (
                                    <p className="mt-2.5 line-clamp-3 text-[16px] leading-relaxed text-zi-text-sub break-keep sm:text-[18px]">{lead.summary}</p>
                                )}
                            </Link>
                        </article>

                        {/* 주요 기사 */}
                        {side.length > 0 && (
                            <section aria-label="주요 기사" className="lg:order-1">
                                <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-1 lg:gap-0">
                                    {side.map((post) => (
                                        <li key={post.id} className="border-t border-zi-line pt-5 lg:mt-5 lg:first:mt-0 lg:first:border-0 lg:first:pt-0">
                                            <Link href={post.href} className="group block">
                                                <Thumbnail post={post} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 290px" className="aspect-video" />
                                                <PostLabel post={post} className="mt-3" />
                                                <h3 className="mt-1 text-[19px] font-semibold leading-normal tracking-tight transition-colors break-keep group-hover:text-zi-brand lg:text-[20px]">
                                                    {post.title}
                                                </h3>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}

                        {/* 기업 프로필 */}
                        {companies.length > 0 && (
                            <section aria-labelledby="home-companies" className="lg:order-3 lg:border-l lg:border-zi-line lg:pl-6">
                                <h2 id="home-companies" className="border-b border-zi-line pb-2.5 text-[18px] font-bold">
                                    <Link href="/companies" className="inline-flex items-center gap-0.5 hover:text-zi-brand">
                                        기업 프로필
                                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                    </Link>
                                </h2>
                                <ul className="grid grid-cols-1 sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-1">
                                    {companies.map((company) => (
                                        <li key={company.id} className="border-b border-zi-line lg:last:border-0">
                                            <Link href={`/companies/${company.slug ?? company.id}`} className="group flex items-center justify-between gap-3 py-3.5">
                                                <span className="min-w-0">
                                                    <span className="block text-[17px] font-semibold tracking-tight break-keep group-hover:text-zi-brand">{company.company_name}</span>
                                                    {(company.tagline || company.region) && (
                                                        <span className="mt-0.5 line-clamp-2 text-[13px] leading-normal text-zi-text-meta break-keep">{company.tagline || company.region?.name}</span>
                                                    )}
                                                </span>
                                                <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-zi-line bg-white p-2">
                                                    {company.logo_url ? (
                                                        // eslint-disable-next-line @next/next/no-img-element
                                                        <img src={company.logo_url} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
                                                    ) : (
                                                        <Building2 className="h-5 w-5 text-zi-text-meta" aria-hidden="true" />
                                                    )}
                                                </span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}
                    </div>
                )}

                {/* 최신 기사 */}
                {recent.length > 0 && (
                    <section aria-labelledby="home-latest" className="border-t-[3px] border-zi-navy pt-3.5">
                        <div className="flex items-center justify-between pb-3 lg:pb-4">
                            <h2 id="home-latest" className="text-[20px] font-bold tracking-tight sm:text-[22px]">최신 기사</h2>
                            <Link href="/magazine" className="inline-flex min-h-11 items-center gap-0.5 text-[14px] text-zi-text-sub hover:text-zi-brand">
                                전체 기사
                                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                        </div>
                        <ul className="grid grid-cols-1 sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-3">
                            {recent.map((post, i) => {
                                const large = i < LARGE_COUNT;
                                return (
                                    <li key={post.id} className={cn('border-t border-zi-line py-4', large && 'lg:border-0 lg:pb-5 lg:pt-0')}>
                                        <Link href={post.href} className={cn('group flex justify-between gap-4', large && 'lg:flex-col-reverse lg:justify-end lg:gap-3')}>
                                            <div className="min-w-0">
                                                <PostLabel post={post} />
                                                <h3 className="mt-1 line-clamp-3 text-[18px] font-semibold leading-normal tracking-tight transition-colors break-keep group-hover:text-zi-brand">
                                                    {post.title}
                                                </h3>
                                            </div>
                                            <Thumbnail
                                                post={post}
                                                sizes={large ? '(max-width: 1024px) 112px, 390px' : '112px'}
                                                className={cn('h-[68px] w-[104px] shrink-0', large && 'lg:aspect-video lg:h-auto lg:w-full')}
                                            />
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                )}
            </div>
        </div>
    );
}

/** 'Start-up' 같은 영문 합성어가 하이픈에서 줄이 나뉘지 않게 */
function keepHyphenated(title: string) {
    return title.split(/([A-Za-z]+(?:-[A-Za-z]+)+)/).map((part, i) => (i % 2 === 1 ? <span key={i} className="whitespace-nowrap">{part}</span> : part));
}

/** 지역·분류와 광고·협찬 등 표시. 표시는 사진이 없어도 보이도록 제목 위에 둔다 */
function PostLabel({ post, className }: { post: FrontPost; className?: string }) {
    return (
        <p className={cn('flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-semibold text-zi-brand', className)}>
            <span>{[post.regionName, post.categoryName].filter(Boolean).join(' · ')}</span>
            <DisclosureBadge value={post.disclosure} />
        </p>
    );
}

/** 제목 링크 안의 장식 사진이라 alt는 비움 (제목이 바로 옆에 있음) */
function Thumbnail({ post, sizes, priority, className }: { post: FrontPost; sizes: string; priority?: boolean; className?: string }) {
    return (
        <div className={cn('relative overflow-hidden bg-zi-tint', className)}>
            {post.thumbnailUrl && (
                <Image
                    src={priority ? post.thumbnailUrl : cardImageSrc(post.thumbnailUrl)}
                    alt=""
                    fill
                    sizes={sizes}
                    priority={priority}
                    className="object-cover"
                />
            )}
        </div>
    );
}
