import type { CSSProperties, ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import type { LinkPageArticle, LinkPageData, LinkPageLink } from '@/lib/org-link-page';
import { cardThemeVars, timelineNodeColor } from '@/lib/card-theme';
import { CHANNEL_TYPES } from '@/lib/org-channels';
import { formatRadarDate, getOrgInitial } from '@/lib/radar';
import { siteConfig } from '@/config/site';
import { BrandIcon } from './BrandIcon';
import { LinkPageLeadForm } from './LinkPageLeadForm';
import { LinkPageTracker } from './LinkPageTracker';
import { LinkPageVideo } from './LinkPageVideo';
import { externalAttrs, iconLabel, InquiryIcon, inquiryLabel, linkTrackAttrs, moreArticlesLink, moreNewsAttrs, newsAttrs, trackAttrs } from './link-page-parts';
import s from './card-themes.module.css';

const PROFILE_LABEL = '진사이트 프로필 전체 보기';

/**
 * 테마 카드(관제 화면·컬러 블록·타임라인). 기본 테마는 DefaultLinkPage가 그린다.
 * 들어가는 항목과 통계 키는 기본 카드와 같고 배치·색만 다르다.
 * preview: 관리자 미리보기. 통계와 영상(자동재생 집계)을 빼고 누를 수 없게 한다
 */
export function ThemedLinkPage({ data, preview = false }: { data: LinkPageData; preview?: boolean }) {
    const vars = cardThemeVars(data.cardTheme);
    const theme = data.cardTheme.theme;
    const Body = theme === 'night' ? NightCard : theme === 'block' ? BlockCard : TimelineCard;
    const video =
        data.videoUrl && !preview ? (
            <LinkPageVideo videoUrl={data.videoUrl} posterUrl={data.videoPosterUrl} orgName={data.name} slug={data.slug} />
        ) : null;

    return (
        <div className={`${s.page} ${s[theme]}`} style={vars as CSSProperties} inert={preview}>
            <main id="org-links" className={`${s.card} ${data.inquiry ? s.withInquiry : ''}`}>
                <Body data={data} vars={vars} video={video} />
                <Footer />
                <div className={s.bar}>
                    {data.inquiry && (
                        <a
                            href={data.inquiry.href}
                            {...externalAttrs(data.inquiry.href)}
                            {...trackAttrs({ key: 'inquiry', label: inquiryLabel(data.inquiry), kind: 'cta' })}
                            className={s.cta}
                        >
                            <InquiryIcon type={data.inquiry.type} />
                            문의하기
                        </a>
                    )}
                    <LinkPageLeadForm
                        slug={data.slug}
                        orgName={data.name}
                        primary={!data.inquiry}
                        label={data.cardTheme.leadLabel}
                        triggerClassName={data.inquiry ? s.leadLink : s.cta}
                    />
                </div>
            </main>
            {!preview && <LinkPageTracker slug={data.slug} orgId={data.id} />}
        </div>
    );
}

interface BodyProps {
    data: LinkPageData;
    vars: Record<string, string>;
    video: ReactNode;
}

function groupLinks(links: LinkPageLink[]) {
    return {
        icons: links.filter((l) => l.display === 'icon'),
        cards: links.filter((l) => l.display === 'card'),
        buttons: links.filter((l) => l.display === 'button'),
    };
}

const profileHref = (data: LinkPageData) => `/companies/${encodeURIComponent(data.slug)}`;
const profileAttrs = trackAttrs({ key: 'profile', label: PROFILE_LABEL, kind: 'internal' });
const articleAttrs = (a: LinkPageArticle) => trackAttrs({ key: `article:${a.id}`, label: a.title, kind: 'internal' });

/** 투명 로고가 있으면 배경 위에 바로, 없으면 흰 판 위에 기본 로고 */
function Logo({ data, className }: { data: LinkPageData; className: string }) {
    const clear = data.cardTheme.logoUrl;
    const src = clear ?? data.logoUrl;
    return (
        <span className={`${className} ${clear ? '' : s.logoTile}`}>
            {src ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={src} alt={`${data.name} 로고`} />
            ) : (
                <span aria-hidden="true">{getOrgInitial(data.name)}</span>
            )}
        </span>
    );
}

function Photo({ src }: { src: string }) {
    /* eslint-disable-next-line @next/next/no-img-element */
    return <img src={src} alt="" className={s.photo} />;
}

/** SNS는 아이콘 대신 이름을 쓴 글자 버튼 (어두운 배경·대표색 위에서 로고 색이 묻히지 않게) */
function SocialLinks({ links }: { links: LinkPageLink[] }) {
    if (links.length === 0) return null;
    return (
        <ul className={s.social}>
            {links.map((l) => (
                <li key={l.key}>
                    <a href={l.url} {...externalAttrs(l.url)} {...linkTrackAttrs(l)} aria-label={iconLabel(l)}>
                        {l.channelType === 'other' || l.channelType === 'homepage' ? l.label : CHANNEL_TYPES[l.channelType].label}
                    </a>
                </li>
            ))}
        </ul>
    );
}

function ArticleText({ article }: { article: LinkPageArticle }) {
    const date = formatRadarDate(article.date);
    return (
        <span className={s.text}>
            {date && <span className={s.meta}>{date}</span>}
            <span className={s.title}>{article.title}</span>
        </span>
    );
}

function ArticleRow({ article }: { article: LinkPageArticle }) {
    return (
        <a href={article.path} {...articleAttrs(article)} className={s.row}>
            {article.thumbnailUrl && <Photo src={article.thumbnailUrl} />}
            <ArticleText article={article} />
        </a>
    );
}

function MoreArticles({ data }: { data: LinkPageData }) {
    const more = moreArticlesLink(data);
    return more ? (
        <a {...more.attrs} className={s.more}>
            {more.label}
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </a>
    ) : null;
}

/** 공식 채널 소식: 회사가 쓴 글이라 진사이트 기사와 제목으로 구분한다 */
function ChannelNews({ data }: { data: LinkPageData }) {
    if (data.news.length === 0) return null;
    return (
        <section className={s.news}>
            <h2>공식 채널 소식</h2>
            <ul>
                {data.news.map((item) => (
                    <li key={item.channelId}>
                        <a {...newsAttrs(item)}>
                            <span className={s.meta}>
                                {CHANNEL_TYPES[item.type].label} · {formatRadarDate(item.date)}
                            </span>
                            <span className={s.title}>{item.title}</span>
                        </a>
                    </li>
                ))}
            </ul>
            <a {...moreNewsAttrs(data)} className={s.more}>
                채널 소식 모두 보기
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
        </section>
    );
}

function CardLinkRow({ link }: { link: LinkPageLink }) {
    return (
        <a href={link.url} {...externalAttrs(link.url)} {...linkTrackAttrs(link)} className={s.row}>
            {link.thumbnailUrl ? (
                <Photo src={link.thumbnailUrl} />
            ) : (
                <span className={s.iconTile}>
                    <BrandIcon type={link.channelType} className="h-6 w-6" />
                </span>
            )}
            <span className={s.text}>
                {link.subtitle && <span className={s.meta}>{link.subtitle}</span>}
                <span className={s.title}>{link.label}</span>
            </span>
        </a>
    );
}

/** 관제 화면: 최신 기사 사진에 카메라 감지 모서리. 고객 링크를 프로필보다 위에 둔다 */
function NightCard({ data, video }: BodyProps) {
    const { icons, cards, buttons } = groupLinks(data.links);
    const [lead, ...rest] = data.articles;
    return (
        <>
            <header className={s.head}>
                <Logo data={data} className={s.logo} />
                <h1>{data.name}</h1>
                {data.tagline && <p>{data.tagline}</p>}
                <SocialLinks links={icons} />
            </header>
            <div className={s.body}>
                {video}
                {lead?.thumbnailUrl ? (
                    <a href={lead.path} {...articleAttrs(lead)} className={s.lead}>
                        <span className={s.detect}>
                            <Photo src={lead.thumbnailUrl} />
                        </span>
                        <ArticleText article={lead} />
                    </a>
                ) : (
                    lead && <ArticleRow article={lead} />
                )}
                {rest.map((a) => (
                    <ArticleRow key={a.id} article={a} />
                ))}
                <MoreArticles data={data} />
                <ChannelNews data={data} />
                {cards.map((l) => (
                    <CardLinkRow key={l.key} link={l} />
                ))}
                <ul className={s.buttons}>
                    {buttons.map((l) => (
                        <li key={l.key}>
                            <a href={l.url} {...externalAttrs(l.url)} {...linkTrackAttrs(l)}>
                                {l.label}
                                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                            </a>
                        </li>
                    ))}
                    <li>
                        <a href={profileHref(data)} {...profileAttrs}>
                            {PROFILE_LABEL}
                            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                        </a>
                    </li>
                </ul>
            </div>
        </>
    );
}

/** 컬러 블록: 대표색 머리 + 큰 사진, 첫 버튼(쇼핑몰·홈페이지)을 맨 앞에 강조 */
function BlockCard({ data, video }: BodyProps) {
    const { icons, cards, buttons } = groupLinks(data.links);
    const [lead, ...rest] = data.articles;
    const [first, ...others] = buttons;
    const button = (l: LinkPageLink, className?: string) => (
        <li key={l.key}>
            <a href={l.url} {...externalAttrs(l.url)} {...linkTrackAttrs(l)} className={className}>
                {l.label}
            </a>
        </li>
    );
    return (
        <>
            <header className={s.head}>
                <Logo data={data} className={s.logo} />
                <h1>{data.name}</h1>
                {data.tagline && <p>{data.tagline}</p>}
            </header>
            {lead?.thumbnailUrl && (
                <a href={lead.path} {...articleAttrs(lead)} className={s.lead}>
                    <span className={s.frame}>
                        <Photo src={lead.thumbnailUrl} />
                    </span>
                    <ArticleText article={lead} />
                </a>
            )}
            <div className={s.body}>
                {video}
                {lead && !lead.thumbnailUrl && <ArticleRow article={lead} />}
                {rest.map((a) => (
                    <ArticleRow key={a.id} article={a} />
                ))}
                <MoreArticles data={data} />
                <ChannelNews data={data} />
                {cards.map((l) => (
                    <CardLinkRow key={l.key} link={l} />
                ))}
                <ul className={s.buttons}>
                    {first && button(first, s.primaryButton)}
                    <li>
                        <a href={profileHref(data)} {...profileAttrs}>
                            {PROFILE_LABEL}
                        </a>
                    </li>
                    {others.map((l) => button(l))}
                </ul>
                <SocialLinks links={icons} />
            </div>
        </>
    );
}

function displayHost(url: string): string | null {
    try {
        const u = new URL(url);
        return /^https?:$/.test(u.protocol) ? u.hostname.replace(/^www\./, '') : null;
    } catch {
        return null;
    }
}

/** 타임라인: 로고에서 시작한 선 위에 기사 → 고객 링크 → 프로필 */
function TimelineCard({ data, vars, video }: BodyProps) {
    const { icons, cards, buttons } = groupLinks(data.links);
    const items: Array<{ key: string; node: ReactNode }> = [
        ...data.articles.map((a) => ({
            key: `article:${a.id}`,
            node: (
                <a href={a.path} {...articleAttrs(a)}>
                    <ArticleText article={a} />
                    {a.thumbnailUrl && <Photo src={a.thumbnailUrl} />}
                </a>
            ),
        })),
        ...(moreArticlesLink(data) ? [{ key: 'articles', node: <MoreArticles data={data} /> }] : []),
        ...(data.news.length > 0 ? [{ key: 'news', node: <ChannelNews data={data} /> }] : []),
        ...[...cards, ...buttons].map((l) => ({
            key: l.key,
            node: (
                <a href={l.url} {...externalAttrs(l.url)} {...linkTrackAttrs(l)}>
                    <span className={s.title}>{l.label}</span>
                    {(l.subtitle ?? displayHost(l.url)) && <span className={s.meta}>{l.subtitle ?? displayHost(l.url)}</span>}
                    {l.thumbnailUrl && <Photo src={l.thumbnailUrl} />}
                </a>
            ),
        })),
        {
            key: 'profile',
            node: (
                <a href={profileHref(data)} {...profileAttrs}>
                    <span className={s.title}>{PROFILE_LABEL}</span>
                    <span className={s.meta}>개요 · 제품·서비스 · 주요 활동</span>
                </a>
            ),
        },
    ];
    return (
        <>
            <header className={s.head}>
                <Logo data={data} className={s.logo} />
                <h1>{data.name}</h1>
                {data.tagline && <p>{data.tagline}</p>}
                <SocialLinks links={icons} />
            </header>
            <div className={s.body}>
                {video && <div className={s.videoSlot}>{video}</div>}
                <ol className={s.line}>
                    {items.map((item, i) => (
                        <li key={item.key} style={{ '--node': timelineNodeColor(vars, i, items.length), '--i': Math.min(i, 6) } as CSSProperties}>
                            {item.node}
                        </li>
                    ))}
                </ol>
            </div>
        </>
    );
}

function Footer() {
    return (
        <footer className={s.foot}>
            <a href="/" {...trackAttrs({ key: 'home', label: siteConfig.brand.name, kind: 'internal' })}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={siteConfig.brand.logoPath} alt="" width={16} height={16} />
                {siteConfig.brand.name}
            </a>
            {/* 진사이트 자체 등록 안내: data-link-key 없음 → 카드 통계에 안 잡힘 */}
            <a href={siteConfig.contact.href} data-zi-cta="card_footer">
                {siteConfig.contact.registerLabel} →
            </a>
        </footer>
    );
}
