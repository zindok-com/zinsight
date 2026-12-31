/**
 * 매거진 기사 본문 렌더러 — 공개 기사 페이지와 관리자 미리보기가 함께 쓴다.
 * 본문 스타일은 이 파일에만 둔다(레이아웃 CSS에 기대지 않음). 훅이 없어 서버·클라이언트 양쪽에서 렌더된다.
 */
import React from 'react';
import { sanitizeHref } from '@/lib/utils';
import { extractYouTubeId, isDirectVideoUrl } from '@/lib/video';

export interface ArticleStructuredContent {
    lead?: string;
    bodies?: { title: string; content: string }[];
    closing?: string;
    /** 클로징 강조 박스(편집 요약일 때만 켬). 없으면 꺼짐 */
    closingHighlight?: boolean;
    thumbnailAlt?: string;
    thumbnailCaption?: string;
}

/** 클로징 첫 줄 전체가 굵은 글씨(60자 이하)면 소제목으로 분리 */
function splitClosingHeading(closing: string): { heading: string | null; rest: string } {
    const match = closing.trimStart().match(/^\*\*\{?([^*{}\n]{1,60})\}?\*\*[ \t]*\r?\n([\s\S]+)$/);
    if (!match || !match[2].trim()) return { heading: null, rest: closing };
    return { heading: match[1].trim(), rest: match[2].replace(/^\s+/, '') };
}

/** 저장된 content 문자열 → 구조화 본문. JSON이 아니면(구형 기사) null */
export function parseArticleContent(content: string | null | undefined): ArticleStructuredContent | null {
    if (!content || !content.trim().startsWith('{')) return null;
    try {
        return JSON.parse(content);
    } catch (e) {
        console.error('Failed to parse content JSON:', e);
        return null;
    }
}

interface LinkOptions {
    /** 대가를 받은 기사(광고·협찬)면 사이트 밖 링크에 모두 rel="sponsored" */
    sponsoredLinks: boolean;
    /** 미리보기: 내부 링크도 새 탭으로 열어 편집 화면을 벗어나지 않게 */
    forceNewTab: boolean;
}

function isInternalHref(url: string): boolean {
    return url.startsWith('/') || url.startsWith('#') || /^https?:\/\/(www\.)?zinsight\.co\.kr(\/|$)/i.test(url);
}

function renderHighlightedParts(text: string, opts: LinkOptions) {
    const parts = text.split(/(\*\*\{.*?\}\*\*|\*\*.*?\*\*|\[.*?\]\(.*?\))/g);
    return parts.map((part, i) => {
        if (part.startsWith('**{') && part.endsWith('}**')) {
            const content = part.slice(3, -3);
            return <span key={i} className="font-bold text-zi-blue underline decoration-zi-blue/30 underline-offset-4">{content}</span>;
        }
        if (part.startsWith('**') && part.endsWith('**')) {
            const content = part.slice(2, -2);
            return <span key={i} className="font-bold text-zi-blue">{content}</span>;
        }
        if (part.startsWith('[') && part.endsWith(')')) {
            const match = part.match(/^\[(.*?)\]\((.*?)(?:\s+"(.*?)")?\)$/);
            if (match) {
                const linkText = match[1];
                const url = sanitizeHref(match[2].trim());
                if (!url) return linkText;
                const title = match[3];
                // 사이트 내부 링크는 같은 탭에서 열고, 외부 링크만 새 탭으로
                const internal = isInternalHref(url);
                const isSponsored = title === 'sponsored' || (opts.sponsoredLinks && !internal);
                const rel = isSponsored ? 'sponsored noopener' : 'noopener';
                const newTab = opts.forceNewTab || !internal;
                return (
                    <a
                        key={i}
                        href={url}
                        target={newTab ? '_blank' : undefined}
                        rel={internal && !isSponsored && !newTab ? undefined : rel}
                        className="font-bold text-zi-blue underline underline-offset-4 decoration-zi-blue/30 hover:text-zi-blue/80 transition-colors"
                    >
                        {linkText}
                    </a>
                );
            }
        }
        return part;
    });
}

type HighlightBlock =
    | { type: 'image'; url: string; alt?: string; caption?: string }
    | { type: 'video'; url: string; youtubeId?: string | null; caption?: string }
    | { type: 'divider' }
    | { type: 'spacer'; size: 'xs' | 'sm' | 'md' | 'lg' | 'xl' }
    | { type: 'bullet'; text: string }
    | { type: 'paragraph'; text: string };

// Inline custom parser for **text** -> zi-blue, **{text}** -> zi-blue + underline, and bullet points
// lineHeight: 단락 줄간격 클래스(리드는 1.6, 그 밖은 1.8)
function HighlightedText({ text, opts, lineHeight = 'leading-[1.8]' }: { text: string; opts: LinkOptions; lineHeight?: string }) {
    if (!text) return null;

    const lines = text.split('\n');
    const blocks: HighlightBlock[] = [];
    let emptyLineCount = 0;

    const flushSpacers = () => {
        if (emptyLineCount === 1) {
            blocks.push({ type: 'spacer', size: 'sm' });
        } else if (emptyLineCount === 2) {
            blocks.push({ type: 'spacer', size: 'md' });
        } else if (emptyLineCount >= 3) {
            blocks.push({ type: 'spacer', size: 'lg' });
        }
        emptyLineCount = 0;
    };

    for (const rawLine of lines) {
        const trimmed = rawLine.trim();

        if (!trimmed) {
            emptyLineCount++;
            continue;
        }

        flushSpacers();

        // 1. 구분선 매칭 (---, ***, ___)
        if (/^(\-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
            blocks.push({ type: 'divider' });
            continue;
        }

        // 2. 명시적 여백 태그 매칭 ([여백], [여백:좁게], [여백:sm], [space:xs] 등)
        if (/^\[(여백|space|spacer)(:?(xs|sm|md|lg|xl|좁게|미세|보통|중간|넓게)?)\]$/i.test(trimmed)) {
            const match = trimmed.match(/^\[(여백|space|spacer)(:?(xs|sm|md|lg|xl|좁게|미세|보통|중간|넓게)?)\]$/i);
            const sizeRaw = match?.[2]?.replace(':', '').toLowerCase() || 'xs';
            let size: 'xs' | 'sm' | 'md' | 'lg' | 'xl' = 'xs';
            if (sizeRaw === 'xs' || sizeRaw === '좁게' || sizeRaw === '미세') size = 'xs';
            else if (sizeRaw === 'sm') size = 'sm';
            else if (sizeRaw === 'md' || sizeRaw === '보통' || sizeRaw === '중간') size = 'md';
            else if (sizeRaw === 'lg' || sizeRaw === '넓게') size = 'lg';
            else if (sizeRaw === 'xl') size = 'xl';
            blocks.push({ type: 'spacer', size });
            continue;
        }

        // 3. Markdown 미디어 (![alt](url "caption") - 이미지 및 동영상 통합)
        const imgMatch = trimmed.match(/^!\[(.*?)\]\((.*?)(?:\s+(?:"(.*?)"|'(.*?)'|\((.*?)\)))?\)$/);
        if (imgMatch) {
            const alt = imgMatch[1].trim();
            const mediaUrl = imgMatch[2].trim();
            const caption = imgMatch[3] || imgMatch[4] || imgMatch[5];
            const ytId = extractYouTubeId(mediaUrl);
            if (alt.toLowerCase() === 'video' || alt.toLowerCase() === 'youtube' || ytId || isDirectVideoUrl(mediaUrl)) {
                blocks.push({ type: 'video', url: mediaUrl, youtubeId: ytId, caption });
            } else {
                blocks.push({ type: 'image', alt, url: mediaUrl, caption });
            }
            continue;
        }

        // 4. Raw 동영상 URL 또는 유튜브 링크 단독 라인
        if (/^https?:\/\/\S+$/i.test(trimmed)) {
            const ytId = extractYouTubeId(trimmed);
            if (ytId || isDirectVideoUrl(trimmed)) {
                blocks.push({ type: 'video', url: trimmed, youtubeId: ytId });
                continue;
            }
        }

        // 4-2. Raw 이미지 URL
        const rawUrlMatch = trimmed.match(/^https?:\/\/\S+\.(?:png|jpg|jpeg|gif|webp|svg)(?:\?\S+)?$/i);
        if (rawUrlMatch) {
            blocks.push({ type: 'image', url: rawUrlMatch[0], alt: 'Image' });
            continue;
        }

        // 5. 글머리 기호 (•, ▪ 또는 단독 -, * 뒤에 공백)
        const bulletMatch = trimmed.match(/^(?:([•▪])\s*|([\-\*])(?!\2)\s+)(.*)$/);
        if (bulletMatch) {
            blocks.push({ type: 'bullet', text: bulletMatch[3].trim() });
            continue;
        }

        // 6. 일반 단락
        blocks.push({ type: 'paragraph', text: rawLine });
    }

    return (
        <>
            {blocks.map((block, idx) => {
                if (block.type === 'video') {
                    return (
                        <figure key={idx} className="block my-8 text-center m-0">
                            {block.youtubeId ? (
                                <div className="aspect-video w-full max-w-3xl mx-auto rounded-zi-card overflow-hidden bg-black shadow-sm border border-zi-divider/30">
                                    <iframe
                                        src={`https://www.youtube-nocookie.com/embed/${block.youtubeId}`}
                                        title={block.caption || 'YouTube video player'}
                                        className="w-full h-full border-0"
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                        allowFullScreen
                                    />
                                </div>
                            ) : (
                                <video
                                    src={block.url}
                                    controls
                                    playsInline
                                    preload="metadata"
                                    className="mx-auto w-full max-w-3xl max-h-[520px] rounded-zi-card bg-black shadow-sm border border-zi-divider/30"
                                />
                            )}
                            {block.caption && (
                                <figcaption className="block text-sm text-zi-text-sub mt-3 font-medium">{block.caption}</figcaption>
                            )}
                        </figure>
                    );
                }

                if (block.type === 'image') {
                    return (
                        <figure key={idx} className="block my-8 text-center m-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={block.url}
                                alt={block.alt || ''}
                                loading="lazy"
                                decoding="async"
                                className="mx-auto h-auto max-w-full rounded-zi-card max-h-[450px] object-contain shadow-sm border border-zi-divider/30"
                            />
                            {block.caption && (
                                <figcaption className="block text-sm text-zi-text-sub mt-3 font-medium">{block.caption}</figcaption>
                            )}
                        </figure>
                    );
                }

                if (block.type === 'divider') {
                    return (
                        <span key={idx} className="block py-4">
                            <hr className="border-zi-divider/40" />
                        </span>
                    );
                }

                if (block.type === 'spacer') {
                    const hClass =
                        block.size === 'xs' ? 'h-[5px]' :
                        block.size === 'sm' ? 'h-2.5' :
                        block.size === 'md' ? 'h-[18px]' :
                        block.size === 'lg' ? 'h-7' : 'h-10';
                    return <span key={idx} className={`block ${hClass}`} aria-hidden="true" />;
                }

                if (block.type === 'bullet') {
                    return (
                        <span key={idx} className="flex items-start gap-2.5 mb-2.5 pl-1.5 last:mb-0">
                            <span className="font-bold shrink-0 select-none text-zi-blue leading-relaxed">•</span>
                            <span className="flex-1 leading-relaxed">
                                {renderHighlightedParts(block.text, opts)}
                            </span>
                        </span>
                    );
                }

                return (
                    <span key={idx} className={`block mb-2.5 last:mb-0 ${lineHeight}`}>
                        {renderHighlightedParts(block.text, opts)}
                    </span>
                );
            })}
        </>
    );
}

export interface ArticleBodyProps {
    /** 구조화 본문. null이면 legacyContent를 통째로 렌더 */
    structured: ArticleStructuredContent | null;
    /** 구형(JSON이 아닌) 기사 본문 */
    legacyContent?: string;
    sponsoredLinks?: boolean;
    forceNewTab?: boolean;
}

export function ArticleBody({ structured, legacyContent = '', sponsoredLinks = false, forceNewTab = false }: ArticleBodyProps) {
    const opts: LinkOptions = { sponsoredLinks, forceNewTab };
    const closing = structured?.closing ? splitClosingHeading(structured.closing) : null;
    return (
        <article className="prose prose-zi max-w-none text-zi-on-surface">
            {structured ? (
                /* 구조화된 JSON 데이터 포맷 */
                <div className="space-y-12">
                    {/* 리드 섹션 — 제목 아래 요약 블록: 굵게, 줄마다 분리, 왼쪽 3px 남색 막대.
                        아래 구분선은 다음 블록과의 간격(space-y-12) 한가운데에 after로 그린다 */}
                    {structured.lead && (
                        <p className="relative font-sans m-0 py-1 pl-4 border-l-[3px] border-zi-navy text-[18px] sm:text-[19px] leading-[1.6] font-bold not-italic text-zi-text after:content-[''] after:absolute after:left-0 after:right-0 after:-bottom-6 after:h-px after:bg-zi-line">
                            <HighlightedText text={structured.lead} opts={opts} lineHeight="leading-[1.6]" />
                        </p>
                    )}

                    {/* 본문 섹션들 (제목·내용이 모두 빈 섹션은 건너뜀) */}
                    {structured.bodies?.map((section, idx) => (section.title || section.content) ? (
                        <div key={idx} className="space-y-4">
                            <h3 className="font-h2 font-bold text-[21px] sm:text-h2 text-zi-primary break-keep border-b border-zi-divider pb-2.5">
                                {section.title}
                            </h3>
                            <div className="text-[17px] sm:text-[18px] print:text-[16px] leading-relaxed whitespace-pre-line text-zi-on-surface">
                                <HighlightedText text={section.content} opts={opts} />
                            </div>
                        </div>
                    ) : null)}

                    {/* 클로징 섹션 */}
                    {/* 강조 켬: 연한 파란 배경 + 옅은 브랜드색 테두리 + 위쪽 3px 브랜드색 선 + 안쪽 여백, 글자는 보통 굵기.
                        기사 화면 바탕이 #F6F8FB라 흰색·tint 배경만으로는 구분이 약해 chip 계열 배경을 쓴다(글자 대비 약 15:1) */}
                    {closing && (
                        <div className={structured.closingHighlight
                            ? 'p-6 sm:p-8 bg-zi-chip/60 border border-zi-brand/20 border-t-[3px] border-t-zi-brand rounded-zi-card text-[17px] sm:text-[18px] print:text-[16px] leading-relaxed font-normal text-zi-text'
                            : 'pt-8 border-t border-dashed border-zi-divider text-[17px] sm:text-[18px] print:text-[16px] leading-relaxed'}>
                            {closing.heading && (
                                <h3 className="mt-0 mb-4 font-h2 font-bold text-[19px] sm:text-[21px] leading-snug text-zi-primary break-keep">{closing.heading}</h3>
                            )}
                            <HighlightedText text={closing.rest} opts={opts} />
                        </div>
                    )}
                </div>
            ) : (
                /* 구형 데이터 포맷 */
                <div className="text-[17px] sm:text-[18px] print:text-[16px]">
                    <HighlightedText text={legacyContent} opts={opts} />
                </div>
            )}
        </article>
    );
}
