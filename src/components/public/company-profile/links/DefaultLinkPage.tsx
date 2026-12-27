import { ChevronRight } from 'lucide-react';
import type { LinkPageData } from '@/lib/org-link-page';
import { CHANNEL_TYPES } from '@/lib/org-channels';
import { formatRadarDate, getOrgInitial } from '@/lib/radar';
import { siteConfig } from '@/config/site';
import { BrandIcon } from './BrandIcon';
import { LinkPageLeadForm } from './LinkPageLeadForm';
import { LinkPageTracker } from './LinkPageTracker';
import { LinkPageVideo } from './LinkPageVideo';
import { iconLabel, InquiryIcon, inquiryLabel, isExternal, linkTrackAttrs, moreArticlesLink, moreNewsAttrs, newsAttrs, trackAttrs } from './link-page-parts';

const cardClass =
    'flex min-h-[76px] items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-zi-line transition-colors hover:bg-zi-tint active:bg-zi-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zi-blue';

function Thumb({ src, fallback }: { src: string | null; fallback?: React.ReactNode }) {
    return (
        <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-zi-tint">
            {src ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
            ) : (
                fallback
            )}
        </span>
    );
}

/** 기본 테마 카드. preview: 관리자 미리보기 (통계·영상 없음, 누를 수 없음) */
export function DefaultLinkPage({ data, preview = false }: { data: LinkPageData; preview?: boolean }) {
    const profilePath = `/companies/${encodeURIComponent(data.slug)}`;
    const iconLinks = data.links.filter((l) => l.display === 'icon');
    const cardLinks = data.links.filter((l) => l.display === 'card');
    const buttonLinks = data.links.filter((l) => l.display === 'button');
    const inquiry = data.inquiry;
    const more = moreArticlesLink(data);

    return (
        <div className="min-h-screen bg-zi-tint" inert={preview}>
            <main
                id="org-links"
                className="relative mx-auto flex min-h-screen w-full max-w-[480px] flex-col bg-zi-tint sm:shadow-sm"
            >
                {/* ① 로고·조직명·한 줄 소개 */}
                <header className="bg-zi-tint px-5 pt-10 pb-5 text-center">
                    <span className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-zi-line bg-white text-3xl font-bold text-zi-primary shadow-sm">
                        {data.logoUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={data.logoUrl} alt={`${data.name} 로고`} className="max-h-full max-w-full object-contain p-2" />
                        ) : (
                            <span aria-hidden="true">{getOrgInitial(data.name)}</span>
                        )}
                    </span>
                    <h1 className="mt-4 font-serif text-2xl font-bold text-zi-primary break-keep">{data.name}</h1>
                    {data.tagline && <p className="mt-1.5 text-sm leading-relaxed text-zi-text-sub line-clamp-2 break-keep">{data.tagline}</p>}

                    {/* ② SNS 아이콘 */}
                    {iconLinks.length > 0 && (
                        <ul className="mt-5 flex flex-wrap items-center justify-center gap-3">
                            {iconLinks.map((link) => (
                                <li key={link.key}>
                                    <a
                                        href={link.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={iconLabel(link)}
                                        title={iconLabel(link)}
                                        {...linkTrackAttrs(link)}
                                        className="flex h-11 w-11 items-center justify-center rounded-full border border-zi-line bg-white shadow-sm transition-colors hover:bg-zi-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zi-blue"
                                    >
                                        <BrandIcon type={link.channelType} />
                                    </a>
                                </li>
                            ))}
                        </ul>
                    )}
                </header>

                <div className={`flex-1 px-4 ${inquiry ? 'pb-36' : 'pb-28'}`}>
                    {/* 소개 영상: 불러오기 전에는 접혀 있다가 준비되면 펼쳐짐 (모바일 무음 자동재생) */}
                    {data.videoUrl && !preview && (
                        <LinkPageVideo videoUrl={data.videoUrl} posterUrl={data.videoPosterUrl} orgName={data.name} slug={data.slug} />
                    )}

                    {/* ③ 카드형 링크: 프로필(항상 첫 번째) → 최근 매거진 기사 → 관리자 카드 */}
                    <ul className="flex flex-col gap-3" aria-label="주요 링크">
                        <li>
                            <a href={profilePath} {...trackAttrs({ key: 'profile', label: '진사이트 프로필 전체 보기', kind: 'internal' })} className={cardClass}>
                                <Thumb
                                    src={null}
                                    fallback={
                                        /* eslint-disable-next-line @next/next/no-img-element */
                                        <img src="/img/zinsight_icon.png" alt="" className="h-full w-full object-cover" />
                                    }
                                />
                                <span className="min-w-0 flex-1">
                                    <span className="block text-[11px] font-semibold text-zi-blue">진사이트 기업 프로필</span>
                                    <span className="block truncate text-[15px] font-bold text-zi-text">프로필 전체 보기</span>
                                    <span className="block truncate text-xs text-zi-text-meta">개요 · 제품·서비스 · 주요 활동</span>
                                </span>
                                <ChevronRight className="h-4 w-4 shrink-0 text-zi-text-meta" aria-hidden="true" />
                            </a>
                        </li>
                        {data.articles.map((article) => {
                            const date = formatRadarDate(article.date);
                            return (
                                <li key={article.id}>
                                    <a
                                        href={article.path}
                                        {...trackAttrs({ key: `article:${article.id}`, label: article.title, kind: 'internal' })}
                                        className={cardClass}
                                    >
                                        <Thumb src={article.thumbnailUrl} />
                                        <span className="min-w-0 flex-1">
                                            <span className="block text-[11px] font-semibold text-zi-sponsor-foreground">
                                                진사이트 매거진{date ? ` · ${date}` : ''}
                                            </span>
                                            <span className="block text-[15px] font-bold leading-snug text-zi-text line-clamp-2 break-keep">{article.title}</span>
                                        </span>
                                    </a>
                                </li>
                            );
                        })}
                        {more && (
                            <li className="-my-1.5">
                                <a
                                    {...more.attrs}
                                    className="flex min-h-11 items-center justify-center gap-1 rounded-lg text-sm font-semibold text-zi-blue underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zi-blue"
                                >
                                    {more.label}
                                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                </a>
                            </li>
                        )}
                        {data.news.length > 0 && (
                            <li className="rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-zi-line">
                                <h2 className="text-[13px] font-bold text-zi-text">공식 채널 소식</h2>
                                <ul className="mt-1 divide-y divide-zi-line">
                                    {data.news.map((item) => (
                                        <li key={item.channelId}>
                                            <a {...newsAttrs(item)} className="flex min-h-11 items-center gap-3 py-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zi-blue">
                                                <BrandIcon type={item.type} className="h-5 w-5 shrink-0" />
                                                <span className="min-w-0 flex-1">
                                                    <span className="block text-[11px] font-semibold text-zi-text-meta">
                                                        {CHANNEL_TYPES[item.type].label} · {formatRadarDate(item.date)}
                                                    </span>
                                                    <span className="block text-sm font-semibold leading-snug text-zi-text line-clamp-2 break-keep [overflow-wrap:anywhere]">{item.title}</span>
                                                </span>
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                                <a
                                    {...moreNewsAttrs(data)}
                                    className="flex min-h-11 items-center gap-1 text-sm font-semibold text-zi-blue underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zi-blue"
                                >
                                    채널 소식 모두 보기
                                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                </a>
                            </li>
                        )}
                        {cardLinks.map((link) => (
                            <li key={link.key}>
                                <a
                                    href={link.url}
                                    {...(isExternal(link.url) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                    {...linkTrackAttrs(link)}
                                    className={cardClass}
                                >
                                    <Thumb src={link.thumbnailUrl} fallback={<BrandIcon type={link.channelType} className="h-6 w-6" />} />
                                    <span className="min-w-0 flex-1">
                                        {link.subtitle && <span className="block truncate text-[11px] font-semibold text-zi-text-meta">{link.subtitle}</span>}
                                        <span className="block text-[15px] font-bold leading-snug text-zi-text line-clamp-2 break-keep">{link.label}</span>
                                    </span>
                                </a>
                            </li>
                        ))}
                    </ul>

                    {/* ④ 버튼형 링크 */}
                    {buttonLinks.length > 0 && (
                        <ul className="mt-5 flex flex-col gap-2.5" aria-label="바로가기">
                            {buttonLinks.map((link) => (
                                <li key={link.key}>
                                    <a
                                        href={link.url}
                                        {...(isExternal(link.url) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                        {...linkTrackAttrs(link)}
                                        className="flex min-h-[52px] items-center justify-center rounded-xl bg-white px-4 text-center text-[15px] font-bold text-zi-text shadow-sm ring-1 ring-zi-line transition-colors hover:bg-zi-tint active:bg-zi-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zi-blue break-keep"
                                    >
                                        {link.label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    )}

                    {/* ⑥ 하단 표기: '진사이트 기업 프로필'는 위 프로필 카드 라벨 하나만 두고 여기는 브랜드 표기 (통계 key 'home' 유지) */}
                    <p className="mt-10 text-center text-xs text-zi-text-meta">
                        <a
                            href="/"
                            {...trackAttrs({ key: 'home', label: siteConfig.brand.name, kind: 'internal' })}
                            className="inline-flex min-h-11 items-center gap-1.5 px-2 underline-offset-2 hover:text-zi-text-sub hover:underline"
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={siteConfig.brand.logoPath} alt="" width={16} height={16} className="rounded" />
                            {siteConfig.brand.name}
                        </a>
                    </p>
                    {/* 진사이트 자체 등록 안내: 고객사 문의·통계와 분리 (data-link-key 없음 → 카드 통계에 안 잡힘, GA는 zinsight_register_cta_click) */}
                    <p className="mt-1 text-center text-[11px] text-zi-text-meta">
                        <a
                            href={siteConfig.contact.href}
                            data-zi-cta="card_footer"
                            className="inline-flex min-h-11 items-center px-2 underline-offset-2 hover:text-zi-text-sub hover:underline"
                        >
                            {siteConfig.contact.registerLabel} →
                        </a>
                    </p>
                </div>

                {/* ⑤ 하단 고정 바: 주 버튼 하나 + 보조 글자 링크 (통계 키 inquiry·lead 유지)
                    연락 수단이 있으면 [문의하기(전화 우선, 없으면 문의 URL·메일)] 아래에 '연락처 남기기' 글자 링크,
                    없으면 [연락처 남기기]가 주 버튼 */}
                <div className="fixed inset-x-0 bottom-0 z-10 mx-auto w-full max-w-[480px] border-t border-zi-line bg-white/95 px-4 pt-3 pb-[calc(0.25rem+env(safe-area-inset-bottom))] backdrop-blur">
                    <div className={inquiry ? 'flex flex-col' : 'pb-2'}>
                        {inquiry && (
                            <a
                                href={inquiry.href}
                                {...(isExternal(inquiry.href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                {...trackAttrs({ key: 'inquiry', label: inquiryLabel(inquiry), kind: 'cta' })}
                                className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-zi-blue text-[15px] font-bold text-white transition-colors hover:bg-zi-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-zi-blue"
                            >
                                <InquiryIcon type={inquiry.type} />
                                문의하기
                            </a>
                        )}
                        <LinkPageLeadForm slug={data.slug} orgName={data.name} primary={!inquiry} label={data.cardTheme.leadLabel} />
                    </div>
                </div>
            </main>
            {!preview && <LinkPageTracker slug={data.slug} orgId={data.id} />}
        </div>
    );
}
