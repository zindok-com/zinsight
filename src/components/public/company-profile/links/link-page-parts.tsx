import { ExternalLink, Mail, Phone } from 'lucide-react';
import type { LinkPageData, LinkPageInquiry, LinkPageLink } from '@/lib/org-link-page';
import { linkPageKindOf, type LinkPageLinkKind } from '@/lib/org-links';
import { CHANNEL_TYPES } from '@/lib/org-channels';
import type { CardNewsItem } from '@/lib/channel-news';

// 기본 카드와 테마 카드가 함께 쓰는 조각 (통계 속성·문의 라벨·아이콘)

export function isExternal(url: string): boolean {
    return /^https?:\/\//i.test(url);
}

export function externalAttrs(url: string) {
    return isExternal(url) ? { target: '_blank', rel: 'noopener noreferrer' } : {};
}

// 통계 수집 속성 (kind는 통계용 종류: external | internal | cta | social)
export function trackAttrs(link: { key: string; label: string; kind: LinkPageLinkKind }) {
    return { 'data-link-key': link.key, 'data-link-label': link.label, 'data-link-kind': link.kind };
}

export function linkTrackAttrs(link: LinkPageLink) {
    return trackAttrs({ key: link.key, label: link.label, kind: linkPageKindOf(link) });
}

// 통계에 남는 문의 라벨 (수단별로 구분)
export function inquiryLabel(inquiry: LinkPageInquiry): string {
    return inquiry.type === 'tel' ? '문의하기 (전화)' : inquiry.type === 'mail' ? '문의하기 (메일)' : '문의하기 (문의 페이지)';
}

/** 카드에 못 보인 기사가 있을 때만 '기사 N건 모두 보기' (프로필의 주요 활동으로 이동) */
export function moreArticlesLink(data: Pick<LinkPageData, 'slug' | 'articles' | 'articleCount'>) {
    if (data.articleCount <= data.articles.length) return null;
    const label = `기사 ${data.articleCount.toLocaleString()}건 모두 보기`;
    return {
        label,
        attrs: { href: `/companies/${encodeURIComponent(data.slug)}#activity`, ...trackAttrs({ key: 'articles', label: '기사 모두 보기', kind: 'internal' }) },
    };
}

/** 채널 소식 글: 통계는 채널별로 센다 (news:{공식 채널 id}) */
export function newsAttrs(item: CardNewsItem) {
    return {
        href: item.url,
        ...externalAttrs(item.url),
        ...trackAttrs({ key: `news:${item.channelId}`, label: `${CHANNEL_TYPES[item.type].label} 소식`, kind: 'social' }),
    };
}

/** 프로필의 공식 채널 소식으로 이동 */
export function moreNewsAttrs(data: Pick<LinkPageData, 'slug'>) {
    return {
        href: `/companies/${encodeURIComponent(data.slug)}#channel-news`,
        ...trackAttrs({ key: 'news', label: '채널 소식 모두 보기', kind: 'internal' }),
    };
}

export function InquiryIcon({ type, className = 'h-4 w-4' }: { type: LinkPageInquiry['type']; className?: string }) {
    if (type === 'tel') return <Phone className={className} aria-hidden="true" />;
    if (type === 'mail') return <Mail className={className} aria-hidden="true" />;
    return <ExternalLink className={className} aria-hidden="true" />;
}

export function iconLabel(link: LinkPageLink): string {
    // 아이콘만 보이므로 종류 이름을 함께 읽어 줌 (문구가 종류 이름과 같으면 한 번만)
    const typeLabel = link.channelType === 'other' || link.channelType === 'homepage' ? null : CHANNEL_TYPES[link.channelType].label;
    return typeLabel && link.label !== typeLabel ? `${typeLabel}: ${link.label}` : link.label;
}
