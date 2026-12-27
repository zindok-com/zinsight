import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { channelText, channelTypeOf } from '@/lib/org-channels';
import {
    NEWS_FEED_TYPES,
    NEWS_PER_CHANNEL,
    NEWS_TYPES,
    naverBlogIdOf,
    newsEmbedUrl,
    parseNaverBlogFeed,
    parseYoutubeFeed,
    type ChannelNewsGroup,
    type FeedItem,
} from '@/lib/channel-news';

// 공식 채널 소식 읽기·갱신 (서버 전용)

const FETCH_TIMEOUT_MS = 8000;
const MAX_FEED_CHARS = 3_000_000;
const CONCURRENCY = 4;
// 자동 갱신은 하루 한 번. 주소를 외부에서 불러도 이 시간 안에는 다시 가져오지 않는다
const MIN_INTERVAL_MS = 12 * 60 * 60 * 1000;

/** 켜져 있고 보일 글이 있는 채널만, 채널 순서대로 */
export async function getChannelNews(organizationId: number): Promise<ChannelNewsGroup[]> {
    const rows = await prisma.organizationChannel.findMany({
        where: { organization_id: organizationId, deleted_at: null, news_enabled: true, channel_type: { in: [...NEWS_TYPES] } },
        orderBy: [{ sort_order: 'asc' }, { id: 'asc' }],
        select: {
            id: true,
            channel_type: true,
            url: true,
            label: true,
            posts: { where: { is_hidden: false }, orderBy: [{ published_at: 'desc' }, { id: 'desc' }], take: NEWS_PER_CHANNEL },
        },
    });
    return rows.flatMap((r) => {
        if (r.posts.length === 0) return [];
        const type = channelTypeOf(r.channel_type);
        return [
            {
                channelId: r.id,
                type,
                label: channelText(type, r.label),
                channelUrl: r.url,
                posts: r.posts.map((p) => ({ id: p.id, title: p.title, url: p.url, date: p.published_at, embedUrl: newsEmbedUrl(type, p.external_id, p.url) })),
            },
        ];
    });
}

/** 관리자에게 그대로 보여 줄 수 있는 실패 이유 */
class FeedError extends Error {}

async function fetchText(url: string): Promise<string> {
    let res: Response;
    try {
        res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), headers: { 'Accept-Language': 'ko' } });
    } catch {
        throw new FeedError('채널이 응답하지 않습니다.');
    }
    if (!res.ok) throw new FeedError(`채널 응답 오류 (${res.status})`);
    try {
        return (await res.text()).slice(0, MAX_FEED_CHARS);
    } catch {
        throw new FeedError('채널이 응답하지 않습니다.');
    }
}

/** 유튜브 채널 ID. /channel/UC… 주소는 그대로, @핸들 등은 채널 화면에서 한 번만 찾는다 */
async function resolveYoutubeChannelId(channelUrl: string): Promise<string> {
    const u = new URL(channelUrl);
    if (!/^(www\.)?youtube\.com$/.test(u.hostname)) throw new FeedError('유튜브 채널 주소가 아닙니다.');
    const direct = u.pathname.match(/^\/channel\/(UC[\w-]{22})(?:\/|$)/)?.[1];
    if (direct) return direct;
    if (!/^\/(@[^/]+|c\/[^/]+|user\/[^/]+)/.test(u.pathname)) throw new FeedError('유튜브 채널 주소가 아닙니다. 영상 주소는 쓸 수 없습니다.');
    const html = await fetchText(`https://www.youtube.com${u.pathname}`);
    const id = html.match(/feeds\/videos\.xml\?channel_id=(UC[\w-]{22})/)?.[1] ?? html.match(/"externalId":"(UC[\w-]{22})"/)?.[1];
    if (!id) throw new FeedError('유튜브 채널을 찾지 못했습니다.');
    return id;
}

async function loadFeed(channel: { channel_type: string; url: string; news_source_id: string | null }): Promise<{ sourceId: string; items: FeedItem[] }> {
    let sourceId: string | null;
    let items: FeedItem[] | null;
    if (channel.channel_type === 'naver_blog') {
        sourceId = naverBlogIdOf(channel.url);
        if (!sourceId) throw new FeedError('네이버 블로그 주소를 확인해 주세요.');
        items = parseNaverBlogFeed(await fetchText(`https://rss.blog.naver.com/${sourceId}.xml`), sourceId);
    } else {
        sourceId = channel.news_source_id ?? (await resolveYoutubeChannelId(channel.url));
        items = parseYoutubeFeed(await fetchText(`https://www.youtube.com/feeds/videos.xml?channel_id=${sourceId}`));
    }
    if (!items) throw new FeedError('글 목록 형식을 읽지 못했습니다.');
    if (items.length === 0) throw new FeedError('공개된 글이 없습니다.');
    return { sourceId, items };
}

export type RefreshResult = { ok: true; count: number } | { ok: false; error: string };

/**
 * 채널 하나를 갱신. 실패하면 이유만 남기고 저장된 글은 그대로 둔다.
 * 원문에서 지워진 글은 목록에서 빼되, 숨긴 글은 다시 나타나지 않도록 남긴다
 */
export async function refreshChannelNews(channelId: number): Promise<RefreshResult> {
    const channel = await prisma.organizationChannel.findFirst({
        where: { id: channelId, deleted_at: null, channel_type: { in: [...NEWS_FEED_TYPES] } },
        select: { id: true, channel_type: true, url: true, news_source_id: true },
    });
    if (!channel) return { ok: false, error: '자동으로 가져올 수 있는 채널이 아닙니다.' };
    // 가져오는 동안 채널 주소가 바뀌었으면 옛 채널의 결과를 저장하지 않는다
    const unchanged = { id: channel.id, url: channel.url, channel_type: channel.channel_type, deleted_at: null };
    try {
        const { sourceId, items } = await loadFeed(channel);
        const saved = await prisma.$transaction(async (tx) => {
            const { count } = await tx.organizationChannel.updateMany({
                where: unchanged,
                data: { news_source_id: sourceId, news_checked_at: new Date(), news_error: null },
            });
            if (count === 0) return false;
            for (const item of items) {
                const data = { title: item.title, url: item.url, published_at: item.publishedAt };
                await tx.organizationChannelPost.upsert({
                    where: { channel_id_external_id: { channel_id: channel.id, external_id: item.externalId } },
                    create: { channel_id: channel.id, external_id: item.externalId, ...data },
                    update: data,
                });
            }
            await tx.organizationChannelPost.deleteMany({
                where: { channel_id: channel.id, is_hidden: false, external_id: { notIn: items.map((i) => i.externalId) } },
            });
            return true;
        });
        return saved ? { ok: true, count: items.length } : { ok: false, error: '채널 주소가 바뀌었습니다. 다시 시도해 주세요.' };
    } catch (error) {
        const message = error instanceof FeedError ? error.message : '글을 저장하지 못했습니다.';
        if (!(error instanceof FeedError)) console.error('[channel-news] 갱신 실패:', channel.id, error);
        await prisma.organizationChannel.updateMany({ where: unchanged, data: { news_checked_at: new Date(), news_error: message } }).catch(() => {});
        return { ok: false, error: message };
    }
}

/** 프로필과 카드는 slug와 숫자 ID 주소로 열리므로 함께 갱신 */
export function revalidateChannelNews(org: { id: number; slug: string | null }) {
    for (const key of org.slug ? [org.slug, String(org.id)] : [String(org.id)]) {
        revalidatePath(`/companies/${key}`);
        revalidatePath(`/companies/${key}/links`);
    }
}

/** 켜져 있는 블로그·유튜브 전체 갱신 (하루 한 번). 한 채널이 실패해도 나머지는 계속한다 */
export async function refreshAllChannelNews(now = new Date()) {
    const due = await prisma.organizationChannel.findMany({
        where: {
            deleted_at: null,
            news_enabled: true,
            channel_type: { in: [...NEWS_FEED_TYPES] },
            OR: [{ news_checked_at: null }, { news_checked_at: { lt: new Date(now.getTime() - MIN_INTERVAL_MS) } }],
        },
        orderBy: { news_checked_at: 'asc' },
        select: { id: true, organization: { select: { id: true, slug: true } } },
    });
    let failed = 0;
    for (let i = 0; i < due.length; i += CONCURRENCY) {
        await Promise.all(
            due.slice(i, i + CONCURRENCY).map(async (channel) => {
                const result = await refreshChannelNews(channel.id);
                if (result.ok) revalidateChannelNews(channel.organization);
                else failed += 1;
            })
        );
    }
    return { checked: due.length, failed };
}
