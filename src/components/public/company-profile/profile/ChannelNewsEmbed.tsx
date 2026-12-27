'use client';

import { useState } from 'react';
import { ExternalLink, Play } from 'lucide-react';

interface Props {
    title: string;
    url: string;
    dateLabel: string | null;
    dateTime: string;
    embedUrl: string | null;
    /** 세로로 긴 임베드 (인스타그램) */
    tall: boolean;
}

/** 글 한 줄. 임베드가 있으면 누를 때 그 자리에서 열고, 스크립트가 없거나 새 탭으로 열면 원문 링크로 동작한다 */
export function ChannelNewsEmbed({ title, url, dateLabel, dateTime, embedUrl, tall }: Props) {
    const [open, setOpen] = useState(false);
    const Icon = embedUrl && !tall ? Play : ExternalLink;
    return (
        <>
            <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                    if (!embedUrl || open || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    setOpen(true);
                }}
                className="group flex min-h-11 items-start gap-3 py-2.5"
            >
                <Icon className="mt-1 h-3.5 w-3.5 shrink-0 text-zi-text-meta group-hover:text-zi-blue" aria-hidden="true" />
                <span className="min-w-0 flex-1 text-sm leading-relaxed text-zi-text break-keep [overflow-wrap:anywhere] group-hover:text-zi-blue sm:text-[15px]">{title}</span>
                {dateLabel && (
                    <time dateTime={dateTime} className="mt-0.5 shrink-0 text-xs text-zi-text-meta tabular-nums">
                        {dateLabel}
                    </time>
                )}
            </a>
            {open && embedUrl && (
                <div className="pb-4">
                    <iframe
                        src={embedUrl}
                        title={title}
                        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                        allowFullScreen
                        className={tall ? 'mx-auto h-[640px] w-full max-w-[420px] rounded-xl border border-zi-line bg-white' : 'aspect-video w-full rounded-xl bg-slate-900'}
                    />
                    <a href={url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-1 text-[13px] font-semibold text-zi-blue hover:underline">
                        원문에서 보기
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                </div>
            )}
        </>
    );
}
