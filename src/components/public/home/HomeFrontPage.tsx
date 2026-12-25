import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight, Building2, ChevronRight } from 'lucide-react';
import type { getHomeFrontPosts } from '@/actions/public/magazine-actions';
import { siteConfig } from '@/config/site';
import { getAboutLink } from '@/config/navigation';
import { cardImageSrc } from '@/lib/image-variants';
import { formatMagazineDate } from '@/lib/magazine-date';
import { cn } from '@/lib/utils';

type FrontPost = Awaited<ReturnType<typeof getHomeFrontPosts>>['top'][number];

interface HomeFrontPageProps {
    /** 첫 기사가 톱기사, 나머지가 주요 기사 */
    top: FrontPost[];
    latest: FrontPost[];
    regions: Array<{ id: number; name: string; slug: string }>;
    companies: Array<{
        id: number;
        company_name: string;
        slug: string | null;
        logo_url?: string | null;
        tagline?: string | null;
        region: { name: string } | null;
    }>;
}

/** 메인 지면: 제호 줄 → 톱기사·주요 기사 → 최신 기사 | 지역 지면·기업 프로필 */
export function HomeFrontPage({ top, latest, regions, companies }: HomeFrontPageProps) {
    const [lead, ...headlines] = top;
    const about = getAboutLink();

    return (
        <div className="bg-white text-zi-text">
            <div className="mx-auto max-w-zi-container px-4 pb-14 sm:px-6 sm:pb-20">
                {/* 제호 줄 */}
                <div className="flex items-center justify-between gap-4 border-b-2 border-zi-navy py-3 sm:py-4">
                    <h1 className="text-[14px] font-semibold text-zi-text break-keep sm:text-[15px]">
                        <span className="sr-only">{siteConfig.brand.name} · </span>
                        지역 기업을 취재하고 소개하는 기업 미디어
                    </h1>
                    <Link
                        href={about.href}
                        {...(about.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                        className="inline-flex shrink-0 items-center gap-0.5 text-[13px] text-zi-text-sub hover:text-zi-brand"
                    >
                        {about.label}
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                </div>

                {!lead ? (
                    <p className="py-24 text-center text-zi-text-sub">새 기사를 준비하고 있습니다.</p>
                ) : (
                    <div className="grid grid-cols-1 gap-8 py-6 sm:py-8 lg:grid-cols-12 lg:gap-10">
                        {/* 톱기사 */}
                        <article className={headlines.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12'}>
                            <Link href={lead.href} className="group block">
                                <Thumbnail post={lead} priority sizes="(max-width: 1024px) 100vw, 820px" className="mb-4 aspect-[1200/630] sm:mb-5" />
                                <PostLabel post={lead} />
                                <h2 className="mt-2 font-serif text-[24px] font-bold leading-snug transition-colors break-keep group-hover:text-zi-brand sm:text-[32px]">
                                    {lead.title}
                                </h2>
                                {lead.summary && (
                                    <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-zi-text-sub break-keep sm:text-[16px]">{lead.summary}</p>
                                )}
                                <Byline post={lead} className="mt-3" />
                            </Link>
                        </article>

                        {/* 주요 기사 */}
                        {headlines.length > 0 && (
                            <section aria-labelledby="home-headlines" className="lg:col-span-4 lg:border-l lg:border-zi-line lg:pl-10">
                                <SectionTitle id="home-headlines">주요 기사</SectionTitle>
                                <ul className="divide-y divide-zi-line">
                                    {headlines.map((post) => (
                                        <li key={post.id}>
                                            <Link href={post.href} className="group flex gap-4 py-4">
                                                <div className="min-w-0 flex-1">
                                                    <PostLabel post={post} />
                                                    <h3 className="mt-1.5 line-clamp-3 font-serif text-[16px] font-semibold leading-snug transition-colors break-keep group-hover:text-zi-brand">
                                                        {post.title}
                                                    </h3>
                                                </div>
                                                <Thumbnail post={post} sizes="112px" className="aspect-video w-24 shrink-0 self-start sm:w-28" />
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}
                    </div>
                )}

                {/* 최신 기사 | 지역 지면·기업 프로필 */}
                <div className="grid grid-cols-1 gap-10 pt-4 lg:grid-cols-12">
                    {latest.length > 0 && (
                        <section aria-labelledby="home-latest" className="lg:col-span-8">
                            <SectionTitle id="home-latest" more={{ href: '/magazine', label: '전체 기사' }}>최신 기사</SectionTitle>
                            <ul className="divide-y divide-zi-line">
                                {latest.map((post) => (
                                    <li key={post.id}>
                                        <Link href={post.href} className="group flex gap-4 py-5 sm:gap-6">
                                            <Thumbnail post={post} sizes="(max-width: 640px) 112px, 224px" className="aspect-video w-28 shrink-0 self-start sm:w-56" />
                                            <div className="min-w-0 flex-1">
                                                <PostLabel post={post} />
                                                <h3 className="mt-1.5 line-clamp-3 font-serif text-[16px] font-semibold leading-snug transition-colors break-keep group-hover:text-zi-brand sm:text-[20px]">
                                                    {post.title}
                                                </h3>
                                                {post.summary && (
                                                    <p className="mt-2 hidden text-[14px] leading-relaxed text-zi-text-sub break-keep sm:line-clamp-2">{post.summary}</p>
                                                )}
                                                <Byline post={post} className="mt-2" />
                                            </div>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    <div className="space-y-10 lg:col-span-4 lg:pl-10">
                        {regions.length > 0 && (
                            <section aria-labelledby="home-regions">
                                <SectionTitle id="home-regions">지역 지면</SectionTitle>
                                <ul className="divide-y divide-zi-line">
                                    {regions.map((region) => (
                                        <li key={region.id}>
                                            <Link href={`/magazine/local/${region.slug}`} className="group flex min-h-14 items-center justify-between text-[16px] font-semibold hover:text-zi-brand">
                                                {region.name}
                                                <ArrowRight className="h-4 w-4 text-zi-text-meta group-hover:text-zi-brand" aria-hidden="true" />
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}

                        {companies.length > 0 && (
                            <section aria-labelledby="home-companies">
                                <SectionTitle id="home-companies" more={{ href: '/companies', label: '전체 기업' }}>기업 프로필</SectionTitle>
                                <ul className="divide-y divide-zi-line">
                                    {companies.map((company) => (
                                        <li key={company.id}>
                                            <Link href={`/companies/${company.slug ?? company.id}`} className="group flex items-center gap-3 py-3">
                                                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-zi-btn border border-zi-line bg-white">
                                                    {company.logo_url ? (
                                                        // eslint-disable-next-line @next/next/no-img-element
                                                        <img src={company.logo_url} alt="" loading="lazy" className="max-h-full max-w-full object-contain p-1" />
                                                    ) : (
                                                        <Building2 className="h-5 w-5 text-zi-text-meta" aria-hidden="true" />
                                                    )}
                                                </span>
                                                <span className="min-w-0">
                                                    <span className="block truncate text-[15px] font-semibold group-hover:text-zi-brand">{company.company_name}</span>
                                                    {(company.tagline || company.region) && (
                                                        <span className="block truncate text-[13px] text-zi-text-meta">{company.tagline || company.region?.name}</span>
                                                    )}
                                                </span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

function SectionTitle({ id, more, children }: { id: string; more?: { href: string; label: string }; children: ReactNode }) {
    return (
        <div className="flex items-center justify-between border-b border-zi-navy pb-2">
            <h2 id={id} className="text-[18px] font-bold sm:text-[20px]">{children}</h2>
            {more && (
                <Link href={more.href} className="inline-flex items-center gap-0.5 text-[13px] text-zi-text-sub hover:text-zi-brand">
                    {more.label}
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
            )}
        </div>
    );
}

/** 지역·분류와 후원 표기. 후원 배지는 사진이 없어도 보이도록 제목 위에 둔다 */
function PostLabel({ post }: { post: FrontPost }) {
    return (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-semibold text-zi-brand">
            <span>{[post.regionName, post.categoryName].filter(Boolean).join(' · ')}</span>
            {post.sponsoredBadge && (
                <span className="rounded bg-zi-sponsor px-1.5 py-0.5 text-[11px] font-bold text-zi-sponsor-foreground">{post.sponsoredBadge}</span>
            )}
        </p>
    );
}

function Byline({ post, className }: { post: FrontPost; className?: string }) {
    return (
        <p className={cn('flex items-center gap-2 text-[13px] text-zi-text-meta', className)}>
            <span className="truncate">{post.authorName}</span>
            <time dateTime={new Date(post.date).toISOString()} className="shrink-0">{formatMagazineDate(post.date)}</time>
        </p>
    );
}

/** 제목 링크 안의 장식 사진이라 alt는 비움 (제목이 바로 옆에 있음) */
function Thumbnail({ post, sizes, priority, className }: { post: FrontPost; sizes: string; priority?: boolean; className?: string }) {
    return (
        <div className={cn('relative overflow-hidden rounded-zi-btn bg-zi-tint', className)}>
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
