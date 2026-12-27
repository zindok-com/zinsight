import type { ChannelType } from './org-channels';

// 공식 채널 소식 공용 정의 (DB·서버 모듈을 가져오지 않음: 관리자 화면에서도 사용)
// 블로그·유튜브는 공개 피드에서 자동으로 가져오고, 인스타그램은 관리자가 게시물 주소를 넣는다. 본문은 저장하지 않는다

/** 자동으로 가져오는 채널 */
export const NEWS_FEED_TYPES: readonly ChannelType[] = ['naver_blog', 'youtube'];
/** 관리자가 게시물을 직접 넣는 채널 */
export const NEWS_MANUAL_TYPES: readonly ChannelType[] = ['instagram'];
export const NEWS_TYPES: readonly ChannelType[] = [...NEWS_FEED_TYPES, ...NEWS_MANUAL_TYPES];

/** 프로필에서 채널마다 보이는 글 수 */
export const NEWS_PER_CHANNEL = 3;
/** 카드에 보이는 글 수 (채널마다 최신 1개) */
export const NEWS_ON_CARD = 2;
/** 채널마다 저장하는 글 수. 숨긴 글이 있어도 화면을 채울 수 있게 넉넉히 둔다 */
export const NEWS_STORED = 10;
export const NEWS_TITLE_MAX = 300;

export interface ChannelNewsPost {
    id: number;
    title: string;
    url: string;
    date: Date;
    /** 눌렀을 때 불러올 임베드 주소 (유튜브·인스타그램) */
    embedUrl: string | null;
}

export interface ChannelNewsGroup {
    channelId: number;
    type: ChannelType;
    label: string;
    channelUrl: string;
    posts: ChannelNewsPost[];
}

/** 카드용: 채널마다 최신 글 하나씩, 최신순 */
export interface CardNewsItem {
    channelId: number;
    type: ChannelType;
    label: string;
    title: string;
    url: string;
    date: Date;
}

export function cardNewsFrom(groups: ChannelNewsGroup[]): CardNewsItem[] {
    return groups
        .flatMap(({ channelId, type, label, posts: [post] }) => (post ? [{ channelId, type, label, title: post.title, url: post.url, date: post.date }] : []))
        .sort((a, b) => b.date.getTime() - a.date.getTime())
        .slice(0, NEWS_ON_CARD);
}

function parseUrl(raw: string): URL | null {
    try {
        const u = new URL(raw);
        return u.protocol === 'https:' ? u : null;
    } catch {
        return null;
    }
}

/** 블로그 주소에서 블로그 아이디 */
export function naverBlogIdOf(url: string): string | null {
    const u = parseUrl(url);
    if (!u || !/^(m\.)?blog\.naver\.com$/.test(u.hostname)) return null;
    // PostList.naver?blogId=… 형식은 파라미터, 그 밖은 첫 경로가 아이디
    const id = u.searchParams.get('blogId') ?? u.pathname.split('/')[1] ?? '';
    return /^[A-Za-z0-9_-]{2,30}$/.test(id) ? id : null;
}

/** 인스타그램 게시물·릴스 주소를 정리하고 게시물 코드를 뽑는다. 게시물 주소가 아니면 null */
export function instagramPostOf(raw: string): { code: string; url: string } | null {
    const u = parseUrl(raw.trim());
    if (!u || !/^(www\.)?instagram\.com$/.test(u.hostname)) return null;
    const match = u.pathname.match(/^\/(?:[A-Za-z0-9._]+\/)?(p|reel)\/([A-Za-z0-9_-]{5,40})(?:\/|$)/);
    return match ? { code: match[2], url: `https://www.instagram.com/${match[1]}/${match[2]}/` } : null;
}

export function newsEmbedUrl(type: ChannelType, externalId: string, url: string): string | null {
    if (type === 'youtube' && /^[A-Za-z0-9_-]{11}$/.test(externalId)) {
        return `https://www.youtube-nocookie.com/embed/${externalId}?autoplay=1&playsinline=1&rel=0`;
    }
    if (type === 'instagram') {
        const post = instagramPostOf(url);
        return post ? `${post.url}embed/` : null;
    }
    return null;
}

// ── 피드 읽기 ──

export interface FeedItem {
    externalId: string;
    title: string;
    url: string;
    publishedAt: Date;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function codePoint(n: number): string {
    return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : '';
}

function decode(raw: string): string {
    return raw.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (all, dec, hex, name) => {
        if (dec) return codePoint(Number(dec));
        if (hex) return codePoint(parseInt(hex, 16));
        return ENTITIES[name.toLowerCase()] ?? all;
    });
}

function tagText(xml: string, tag: string): string {
    const match = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`));
    if (!match) return '';
    const cdata = match[1].match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
    return decode(cdata ? cdata[1] : match[1]).replace(/\s+/g, ' ').trim();
}

const cut = (title: string) => Array.from(title).slice(0, NEWS_TITLE_MAX).join('').slice(0, NEWS_TITLE_MAX);

/** 유튜브 제목에 붙은 해시태그를 뺀다. 해시태그뿐인 제목은 그대로 둔다 */
export function withoutHashtags(title: string): string {
    return title.replace(/(^|\s)(?:#+[^\s#]+)+/g, ' ').replace(/\s+/g, ' ').trim() || title;
}

function collect(blocks: string[], read: (xml: string) => Omit<FeedItem, 'publishedAt'> & { date: string } | null): FeedItem[] {
    const items = new Map<string, FeedItem>();
    for (const xml of blocks) {
        const item = read(xml);
        if (!item || !item.title) continue;
        const publishedAt = new Date(item.date);
        if (Number.isNaN(publishedAt.getTime())) continue;
        items.set(item.externalId, { externalId: item.externalId, title: cut(item.title), url: item.url, publishedAt });
    }
    return [...items.values()].sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime()).slice(0, NEWS_STORED);
}

/** 네이버 블로그 RSS. RSS가 아닌 응답이면 null */
export function parseNaverBlogFeed(xml: string, blogId: string): FeedItem[] | null {
    if (!/<rss[\s>]/.test(xml)) return null;
    return collect(xml.match(/<item>[\s\S]*?<\/item>/g) ?? [], (item) => {
        const no = tagText(item, 'link').match(/^https?:\/\/blog\.naver\.com\/[^/?#]+\/(\d{5,20})/)?.[1];
        if (!no) return null;
        return { externalId: no, title: tagText(item, 'title'), url: `https://blog.naver.com/${blogId}/${no}`, date: tagText(item, 'pubDate') };
    });
}

/** 유튜브 채널 피드. 피드가 아닌 응답이면 null */
export function parseYoutubeFeed(xml: string): FeedItem[] | null {
    if (!/<feed[\s>]/.test(xml)) return null;
    return collect(xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [], (entry) => {
        const id = tagText(entry, 'yt:videoId');
        if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return null;
        return {
            externalId: id,
            title: withoutHashtags(tagText(entry, 'title')),
            url: `https://www.youtube.com/watch?v=${id}`,
            date: tagText(entry, 'published'),
        };
    });
}
