'use server';

import { requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/db';
import { channelText, channelTypeOf, type ChannelType } from '@/lib/org-channels';
import { NEWS_FEED_TYPES, NEWS_MANUAL_TYPES, NEWS_STORED, NEWS_TITLE_MAX, NEWS_TYPES, instagramPostOf } from '@/lib/channel-news';
import { refreshChannelNews, revalidateChannelNews } from '@/lib/channel-news-store';

export interface AdminNewsPost {
    id: number;
    title: string;
    url: string;
    publishedAt: string;
    hidden: boolean;
}

export interface AdminNewsChannel {
    id: number;
    type: ChannelType;
    label: string;
    url: string;
    enabled: boolean;
    /** 관리자가 게시물을 직접 넣는 채널 */
    manual: boolean;
    checkedAt: string | null;
    error: string | null;
    posts: AdminNewsPost[];
}

const isManual = (type: string) => (NEWS_MANUAL_TYPES as readonly string[]).includes(type);
const isFeed = (type: string) => (NEWS_FEED_TYPES as readonly string[]).includes(type);

async function loadChannels(organizationId: number): Promise<AdminNewsChannel[]> {
    const rows = await prisma.organizationChannel.findMany({
        where: { organization_id: organizationId, deleted_at: null, channel_type: { in: [...NEWS_TYPES] } },
        orderBy: [{ sort_order: 'asc' }, { id: 'asc' }],
        include: { posts: { orderBy: [{ published_at: 'desc' }, { id: 'desc' }], take: 30 } },
    });
    return rows.map((r) => {
        const type = channelTypeOf(r.channel_type);
        return {
            id: r.id,
            type,
            label: channelText(type, r.label),
            url: r.url,
            enabled: r.news_enabled,
            manual: isManual(type),
            checkedAt: r.news_checked_at?.toISOString() ?? null,
            error: r.news_error,
            posts: r.posts.map((p) => ({ id: p.id, title: p.title, url: p.url, publishedAt: p.published_at.toISOString(), hidden: p.is_hidden })),
        };
    });
}

async function findChannel(channelId: number) {
    return prisma.organizationChannel.findFirst({
        where: { id: Number(channelId), deleted_at: null, channel_type: { in: [...NEWS_TYPES] } },
        select: { id: true, channel_type: true, organization: { select: { id: true, slug: true } } },
    });
}

const NOT_FOUND = { success: false as const, error: '채널을 찾을 수 없습니다. 새로고침해 주세요.' };

/** 바꾼 뒤의 목록을 돌려준다. warning: 저장은 됐지만 알려 줄 내용 */
async function done(org: { id: number; slug: string | null }, warning?: string) {
    revalidateChannelNews(org);
    return { success: true as const, channels: await loadChannels(org.id), warning };
}

function failed(message: string, error: unknown) {
    console.error('[channel-news]', message, error);
    return { success: false as const, error: message };
}

export async function getChannelNewsAdmin(organizationId: number) {
    await requireAdmin();
    try {
        return { success: true as const, channels: await loadChannels(Number(organizationId)) };
    } catch (error) {
        return failed('채널 소식을 불러오지 못했습니다.', error);
    }
}

/** 켜면 바로 한 번 가져온다. 끄면 화면에서만 빠지고 저장된 글은 남는다 */
export async function setChannelNewsEnabled(channelId: number, enabled: boolean) {
    await requireAdmin();
    try {
        const channel = await findChannel(channelId);
        if (!channel) return NOT_FOUND;
        await prisma.organizationChannel.update({ where: { id: channel.id }, data: { news_enabled: enabled === true } });
        const result = enabled === true && isFeed(channel.channel_type) ? await refreshChannelNews(channel.id) : null;
        return await done(channel.organization, result && !result.ok ? result.error : undefined);
    } catch (error) {
        return failed('채널 소식 설정을 바꾸지 못했습니다.', error);
    }
}

export async function refreshChannelNewsNow(channelId: number) {
    await requireAdmin();
    try {
        const channel = await findChannel(channelId);
        if (!channel) return NOT_FOUND;
        const result = await refreshChannelNews(channel.id);
        return await done(channel.organization, result.ok ? undefined : result.error);
    } catch (error) {
        return failed('글을 가져오지 못했습니다.', error);
    }
}

async function findPost(postId: number) {
    return prisma.organizationChannelPost.findUnique({
        where: { id: Number(postId) },
        select: { id: true, channel: { select: { channel_type: true, organization: { select: { id: true, slug: true } } } } },
    });
}

export async function setChannelPostHidden(postId: number, hidden: boolean) {
    await requireAdmin();
    try {
        const post = await findPost(postId);
        if (!post) return { success: false as const, error: '글을 찾을 수 없습니다. 새로고침해 주세요.' };
        await prisma.organizationChannelPost.update({ where: { id: post.id }, data: { is_hidden: hidden === true } });
        return await done(post.channel.organization);
    } catch (error) {
        return failed('글 표시를 바꾸지 못했습니다.', error);
    }
}

/** 인스타그램 게시물 추가. date는 게시일(YYYY-MM-DD, 한국 시간) */
export async function addInstagramPost(channelId: number, input: { url: string; title: string; date: string }) {
    await requireAdmin();
    try {
        const channel = await findChannel(channelId);
        if (!channel || !isManual(channel.channel_type)) return NOT_FOUND;
        const post = instagramPostOf(String(input?.url ?? ''));
        if (!post) return { success: false as const, error: '인스타그램 게시물 주소(https://www.instagram.com/p/…)를 넣어 주세요.' };
        const title = String(input?.title ?? '').replace(/\s+/g, ' ').trim().slice(0, NEWS_TITLE_MAX);
        if (!title) return { success: false as const, error: '제목을 입력해 주세요.' };
        const date = String(input?.date ?? '');
        const publishedAt = new Date(`${date}T00:00:00+09:00`);
        const valid = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(publishedAt.getTime()) && publishedAt.getTime() <= Date.now();
        if (!valid) return { success: false as const, error: '게시일을 확인해 주세요. 오늘 이후 날짜는 넣을 수 없습니다.' };

        const key = { channel_id: channel.id, external_id: post.code };
        const [exists, count] = await Promise.all([
            prisma.organizationChannelPost.findUnique({ where: { channel_id_external_id: key }, select: { id: true } }),
            prisma.organizationChannelPost.count({ where: { channel_id: channel.id } }),
        ]);
        if (exists) return { success: false as const, error: '이미 넣은 게시물입니다.' };
        if (count >= NEWS_STORED) return { success: false as const, error: `게시물은 ${NEWS_STORED}개까지 넣을 수 있습니다. 오래된 게시물을 지워 주세요.` };
        await prisma.organizationChannelPost.create({ data: { ...key, title, url: post.url, published_at: publishedAt } });
        return await done(channel.organization);
    } catch (error) {
        return failed('게시물을 추가하지 못했습니다.', error);
    }
}

/** 직접 넣은 게시물만 지운다. 자동으로 가져온 글은 숨기기를 쓴다 */
export async function deleteInstagramPost(postId: number) {
    await requireAdmin();
    try {
        const post = await findPost(postId);
        if (!post || !isManual(post.channel.channel_type)) return { success: false as const, error: '글을 찾을 수 없습니다. 새로고침해 주세요.' };
        await prisma.organizationChannelPost.delete({ where: { id: post.id } });
        return await done(post.channel.organization);
    } catch (error) {
        return failed('게시물을 지우지 못했습니다.', error);
    }
}
