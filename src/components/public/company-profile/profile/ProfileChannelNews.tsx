import { CHANNEL_TYPES } from '@/lib/org-channels';
import type { ChannelNewsGroup } from '@/lib/channel-news';
import { formatRadarDate } from '@/lib/radar';
import { BrandIcon } from '@/components/public/company-profile/links/BrandIcon';
import { ChannelNewsEmbed } from './ChannelNewsEmbed';

/**
 * 공식 채널 소식. 제목·날짜·원문 링크는 서버에서 글자로 그리고, 영상·게시물은 눌렀을 때만 불러온다.
 * 회사가 쓴 글이므로 진사이트 기사(주요 활동)와 섞지 않는다
 */
export function ProfileChannelNews({ orgName, groups, headingClassName, className = '' }: { orgName: string; groups: ChannelNewsGroup[]; headingClassName: string; className?: string }) {
    return (
        <section id="channel-news" aria-labelledby="channel-news-heading" className={`scroll-mt-[176px] ${className}`}>
            <h2 id="channel-news-heading" className={headingClassName}>
                {orgName} 공식 채널 소식
            </h2>
            <div className="rounded-xl border border-zi-line bg-white px-4 py-4 shadow-sm sm:px-6">
                <p className="text-[13px] text-zi-text-sub break-keep">이 회사가 자기 채널에 직접 올린 글입니다.</p>
                {groups.map((group) => (
                    <div key={group.channelId} className="mt-4">
                        <h3 className="flex items-center gap-2 text-sm font-bold text-zi-primary">
                            <BrandIcon type={group.type} className="h-4 w-4 shrink-0" />
                            {CHANNEL_TYPES[group.type].label}
                        </h3>
                        <ul className="mt-1 divide-y divide-zi-line">
                            {group.posts.map((post) => (
                                <li key={post.id}>
                                    <ChannelNewsEmbed
                                        title={post.title}
                                        url={post.url}
                                        dateLabel={formatRadarDate(post.date)}
                                        dateTime={post.date.toISOString()}
                                        embedUrl={post.embedUrl}
                                        tall={group.type === 'instagram'}
                                    />
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        </section>
    );
}
