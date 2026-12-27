'use client';

import { useEffect, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Eye, EyeOff, Loader2, Plus, RefreshCw, Rss, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { BrandIcon } from '@/components/public/company-profile/links/BrandIcon';
import {
    addInstagramPost,
    deleteInstagramPost,
    getChannelNewsAdmin,
    refreshChannelNewsNow,
    setChannelNewsEnabled,
    setChannelPostHidden,
    type AdminNewsChannel,
    type AdminNewsPost,
} from '@/actions/admin/channel-news-actions';
import { NEWS_PER_CHANNEL } from '@/lib/channel-news';
import { formatRadarDate } from '@/lib/radar';

type Result = { success: true; channels: AdminNewsChannel[]; warning?: string } | { success: false; error: string };

const timeLabel = (iso: string) =>
    new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

/**
 * 공식 채널 소식 관리. 프로필 저장과 별개로 누르는 즉시 반영된다.
 * reloadKey: 공식 채널 목록이 저장될 때마다 바뀌는 값 (채널 추가·삭제를 이 목록에도 반영)
 */
export function ChannelNewsManager({ organizationId, reloadKey }: { organizationId: number; reloadKey: string }) {
    const [channels, setChannels] = useState<AdminNewsChannel[] | null>(null);
    const [loadError, setLoadError] = useState('');
    const [isPending, startTransition] = useTransition();

    useEffect(() => {
        let active = true;
        getChannelNewsAdmin(organizationId)
            .then((res) => {
                if (!active) return;
                setLoadError(res.success ? '' : res.error);
                if (res.success) setChannels(res.channels);
            })
            .catch(() => active && setLoadError('채널 소식을 불러오지 못했습니다. 새로고침해 주세요.'));
        return () => {
            active = false;
        };
    }, [organizationId, reloadKey]);

    const run = (action: () => Promise<Result>, message: string, onDone?: () => void) =>
        startTransition(async () => {
            try {
                const res = await action();
                if (!res.success) {
                    toast.error(res.error);
                    return;
                }
                setChannels(res.channels);
                if (res.warning) toast.warning(res.warning);
                else toast.success(message);
                onDone?.();
            } catch {
                toast.error('처리하지 못했습니다. 다시 시도해 주세요.');
            }
        });

    return (
        <Card>
            <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                    <Rss className="h-4 w-4 text-blue-600" />
                    공식 채널 소식
                    {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" aria-label="처리 중" />}
                </CardTitle>
                <CardDescription>
                    켠 채널의 최신 글 {NEWS_PER_CHANNEL}개가 프로필과 진사이트 카드에 보입니다. 회사가 공식 채널이라고 확인한 것만 켜 주세요. 블로그·유튜브는 하루 한 번 새 글을 가져오고, 인스타그램은 게시물을 직접 넣습니다. 여기서 바꾼 내용은 바로 반영됩니다.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
                {loadError && <p className="text-sm text-red-600">{loadError}</p>}
                {!loadError && !channels && <p className="text-sm text-muted-foreground">불러오는 중입니다.</p>}
                {channels?.length === 0 && (
                    <p className="text-sm text-muted-foreground">네이버 블로그·유튜브·인스타그램 채널이 없습니다. 위 공식 채널에 추가하고 저장하면 여기에 나옵니다.</p>
                )}
                {channels?.map((channel) => (
                    <section key={channel.id} aria-label={`${channel.label} 소식`} className="rounded-lg border bg-white p-3 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <BrandIcon type={channel.type} className="h-5 w-5 shrink-0" />
                            <a href={channel.url} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate text-sm font-semibold hover:underline">
                                {channel.label}
                            </a>
                            <label className="ml-auto inline-flex min-h-9 items-center gap-1.5 text-xs font-medium">
                                <input
                                    type="checkbox"
                                    checked={channel.enabled}
                                    disabled={isPending}
                                    onChange={(e) => {
                                        const next = e.target.checked;
                                        run(() => setChannelNewsEnabled(channel.id, next), next ? '소식을 켰습니다.' : '소식을 껐습니다.');
                                    }}
                                    className="h-4 w-4"
                                />
                                소식 보이기
                            </label>
                            {!channel.manual && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={isPending}
                                    onClick={() => run(() => refreshChannelNewsNow(channel.id), '최신 글을 가져왔습니다.')}
                                    className="h-9 gap-1 text-xs"
                                >
                                    <RefreshCw className="h-3.5 w-3.5" /> 지금 갱신
                                </Button>
                            )}
                        </div>
                        {channel.error && (
                            <p className="text-xs text-amber-700">
                                마지막 갱신 실패: {channel.error}
                                {channel.posts.length > 0 && ' 저장된 글을 계속 보여 줍니다.'}
                            </p>
                        )}
                        {!channel.error && channel.checkedAt && !channel.manual && <p className="text-xs text-slate-500">마지막 갱신 {timeLabel(channel.checkedAt)}</p>}
                        {channel.posts.length > 0 && (
                            <PostList
                                channel={channel}
                                disabled={isPending}
                                onToggle={(post) => run(() => setChannelPostHidden(post.id, !post.hidden), post.hidden ? '글을 다시 보입니다.' : '글을 숨겼습니다.')}
                                onDelete={(post) => run(() => deleteInstagramPost(post.id), '게시물을 지웠습니다.')}
                            />
                        )}
                        {channel.manual && (
                            <InstagramForm
                                disabled={isPending}
                                onAdd={(input, reset) => run(() => addInstagramPost(channel.id, input), '게시물을 추가했습니다.', reset)}
                            />
                        )}
                    </section>
                ))}
            </CardContent>
        </Card>
    );
}

function PostList({
    channel,
    disabled,
    onToggle,
    onDelete,
}: {
    channel: AdminNewsChannel;
    disabled: boolean;
    onToggle: (post: AdminNewsPost) => void;
    onDelete: (post: AdminNewsPost) => void;
}) {
    // 실제 화면에 나오는 글 (숨기지 않은 최신 글)
    const shown = new Set(channel.enabled ? channel.posts.filter((p) => !p.hidden).slice(0, NEWS_PER_CHANNEL).map((p) => p.id) : []);
    return (
        <ul className="divide-y">
            {channel.posts.map((post) => (
                <li key={post.id} className="flex items-center gap-2 py-1.5">
                    <a
                        href={post.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`min-w-0 flex-1 truncate text-sm hover:underline ${post.hidden ? 'text-slate-400 line-through' : ''}`}
                    >
                        {post.title}
                    </a>
                    {shown.has(post.id) && <span className="shrink-0 rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-700">표시 중</span>}
                    <span className="shrink-0 text-xs text-slate-500 tabular-nums">{formatRadarDate(post.publishedAt)}</span>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={disabled}
                        onClick={() => onToggle(post)}
                        className="h-9 w-9 shrink-0 p-0"
                        aria-label={`${post.title} ${post.hidden ? '다시 보이기' : '숨기기'}`}
                    >
                        {post.hidden ? <EyeOff className="h-4 w-4 text-slate-400" /> : <Eye className="h-4 w-4" />}
                    </Button>
                    {channel.manual && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={disabled}
                            onClick={() => onDelete(post)}
                            className="h-9 w-9 shrink-0 p-0 text-red-500 hover:bg-red-50 hover:text-red-600"
                            aria-label={`${post.title} 삭제`}
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    )}
                </li>
            ))}
        </ul>
    );
}

const EMPTY = { url: '', title: '', date: '' };

function InstagramForm({ disabled, onAdd }: { disabled: boolean; onAdd: (input: typeof EMPTY, reset: () => void) => void }) {
    const [input, setInput] = useState(EMPTY);
    const set = (patch: Partial<typeof EMPTY>) => setInput((prev) => ({ ...prev, ...patch }));
    return (
        <div className="flex flex-col gap-1.5 sm:flex-row">
            <Input value={input.url} onChange={(e) => set({ url: e.target.value })} placeholder="게시물 주소 https://www.instagram.com/p/…" aria-label="인스타그램 게시물 주소" inputMode="url" className="h-9 sm:flex-1" />
            <Input value={input.title} onChange={(e) => set({ title: e.target.value })} placeholder="화면에 보일 제목" aria-label="게시물 제목" maxLength={100} className="h-9 sm:flex-1" />
            <Input type="date" value={input.date} onChange={(e) => set({ date: e.target.value })} aria-label="게시일" className="h-9 sm:w-40" />
            <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled || !input.url.trim() || !input.title.trim() || !input.date}
                onClick={() => onAdd(input, () => setInput(EMPTY))}
                className="h-9 shrink-0 gap-1"
            >
                <Plus className="h-3.5 w-3.5" /> 추가
            </Button>
        </div>
    );
}
