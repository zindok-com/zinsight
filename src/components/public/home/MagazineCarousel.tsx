'use client';

import React, { useRef, useState, useEffect, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import { cardImageSrc } from '@/lib/image-variants';

interface MagazinePost {
    id: number;
    title: string;
    summary: string | null;
    slug: string;
    href: string;
    thumbnailUrl: string | null;
    industryName: string;
    /** 후원 기사 배지 문구 (없으면 null) */
    sponsoredBadge?: string | null;
    authorName: string | null;
    author?: {
        name: string;
        slug: string;
    } | null;
    publishedAt?: Date | null;
    createdAt: Date;
}

interface MagazineCarouselProps {
    posts: MagazinePost[];
}

// 서버 렌더링·하이드레이션 시점에는 false, 브라우저에 붙은 뒤에는 true
const noopSubscribe = () => () => {};
function useIsClient(): boolean {
    return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

type SlideSet = 'before' | 'main' | 'after';

export function MagazineCarousel({ posts }: MagazineCarouselProps) {
    const isClient = useIsClient();
    const scrollRef = useRef<HTMLDivElement>(null);
    const [activeIndex, setActiveIndex] = useState(0);
    const isScrolling = useRef(false);

    // 무한 순환(앞뒤 복제)은 기사가 2개 이상이고 브라우저에 붙은 뒤에만 켬.
    // 서버 HTML에는 원본 1벌만 내보내 검색엔진·텍스트 추출에서 기사 목록이 3번 읽히지 않게 함
    const showControls = Boolean(posts && posts.length > 1);
    const hasMultiple = showControls && isClient;

    const slides: Array<{ post: MagazinePost; set: SlideSet }> = hasMultiple
        ? (['before', 'main', 'after'] as const).flatMap((set) => posts.map((post) => ({ post, set })))
        : posts.map((post) => ({ post, set: 'main' as const }));

    // 각 카드 간의 실제 스크롤 스텝(카드 너비 + gap)을 정확히 계산하는 헬퍼
    const getStep = () => {
        const el = scrollRef.current;
        if (!el) return 0;
        const cards = el.querySelectorAll<HTMLElement>(':scope > div');
        if (cards.length >= 2) {
            return cards[1].offsetLeft - cards[0].offsetLeft;
        }
        if (cards.length === 1) {
            const cardWidth = cards[0].clientWidth;
            const style = window.getComputedStyle(el);
            const gap = parseFloat(style.columnGap || style.gap || '0') || 0;
            return cardWidth + gap;
        }
        return el.clientWidth;
    };

    // 초기 마운트 시 2번째 클론 세트(중간) 시작 부분으로 스크롤 위치 이동
    useEffect(() => {
        const el = scrollRef.current;
        if (!el || !hasMultiple) return;

        // 렌더링 완료 후 정확한 offsetLeft를 측정하기 위해 requestAnimationFrame 사용
        requestAnimationFrame(() => {
            const step = getStep();
            if (step > 0) {
                el.scrollLeft = posts.length * step;
            }
        });
    }, [posts, hasMultiple]);

    const scroll = (direction: 'left' | 'right') => {
        if (isScrolling.current || !scrollRef.current || !hasMultiple) return;

        const el = scrollRef.current;
        const { scrollLeft } = el;
        const step = getStep();
        if (step <= 0) return;
        const middleStart = posts.length * step;

        isScrolling.current = true;

        const targetScrollLeft = direction === 'left' 
            ? scrollLeft - step
            : scrollLeft + step;

        el.scrollTo({
            left: targetScrollLeft,
            behavior: 'smooth'
        });

        // 400ms 후 부드러운 스크롤이 끝나면 즉시 보이지 않게 위치를 보정 (Seamless Wrap)
        setTimeout(() => {
            if (!el) {
                isScrolling.current = false;
                return;
            }

            const currentScrollLeft = el.scrollLeft;

            // 오른쪽 영역(3번째 섹션의 끝)으로 들어설 때 중간 섹션으로 무한 순간 이동
            if (currentScrollLeft >= middleStart + posts.length * step) {
                el.scrollTo({
                    left: currentScrollLeft - posts.length * step,
                    behavior: 'auto'
                });
            }
            // 왼쪽 영역(1번째 섹션)으로 들어설 때 중간 섹션으로 무한 순간 이동
            else if (currentScrollLeft < middleStart) {
                el.scrollTo({
                    left: currentScrollLeft + posts.length * step,
                    behavior: 'auto'
                });
            }

            isScrolling.current = false;
        }, 400);
    };

    // 스크롤 및 터치 스와이프 발생 시 dot 활성 인덱스 계산 및 드래그 끝 시점 미세 보정
    useEffect(() => {
        const el = scrollRef.current;
        if (!el || !hasMultiple) return;

        let scrollTimeout: NodeJS.Timeout;

        const handleScroll = () => {
            const step = getStep();
            if (step <= 0) return;
            const middleStart = posts.length * step;

            const offset = el.scrollLeft - middleStart;
            const index = Math.round(offset / step);
            const normalizedIndex = ((index % posts.length) + posts.length) % posts.length;
            setActiveIndex(normalizedIndex);

            // 사용자가 수동 드래그/스와이프 시 스크롤이 멈추면 위치 보정
            if (!isScrolling.current) {
                clearTimeout(scrollTimeout);
                scrollTimeout = setTimeout(() => {
                    const currentScrollLeft = el.scrollLeft;
                    if (currentScrollLeft >= middleStart + posts.length * step) {
                        el.scrollTo({
                            left: currentScrollLeft - posts.length * step,
                            behavior: 'auto'
                        });
                    } else if (currentScrollLeft < middleStart) {
                        el.scrollTo({
                            left: currentScrollLeft + posts.length * step,
                            behavior: 'auto'
                        });
                    }
                }, 150);
            }
        };

        el.addEventListener('scroll', handleScroll, { passive: true });
        return () => {
            el.removeEventListener('scroll', handleScroll);
            clearTimeout(scrollTimeout);
        };
    }, [posts.length, hasMultiple]);

    if (!posts || posts.length === 0) {
        return (
            <div className="flex h-64 items-center justify-center rounded-zi-card border border-zi-divider bg-zi-tint text-zi-on-surface-variant">
                표시할 매거진 기사가 없습니다.
            </div>
        );
    }

    // 썸네일 없는 카드 배경 (색 토큰)
    const placeholderClasses = ['bg-zi-tint', 'bg-zi-chip', 'bg-zi-line'];

    return (
        <div className="group relative">
            {/* 데스크탑 내비게이션 버튼 (기사가 2개 이상일 때만 표시, 서버 HTML에도 포함해 레이아웃 이동 방지) */}
            {showControls && (
                <>
                    <button 
                        onClick={() => scroll('left')}
                        className="absolute -left-4 top-[150px] z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-zi-divider bg-white shadow-md transition-all hover:bg-zi-surface-high hover:scale-105 active:scale-95 disabled:opacity-0 hidden lg:flex"
                        aria-label="Previous slide"
                    >
                        <ChevronLeft className="h-6 w-6 text-zi-primary" />
                    </button>
                    <button 
                        onClick={() => scroll('right')}
                        className="absolute -right-4 top-[150px] z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-zi-divider bg-white shadow-md transition-all hover:bg-zi-surface-high hover:scale-105 active:scale-95 disabled:opacity-0 hidden lg:flex"
                        aria-label="Next slide"
                    >
                        <ChevronRight className="h-6 w-6 text-zi-primary" />
                    </button>
                </>
            )}

            {/* 슬라이드 컨테이너 */}
            <div 
                ref={scrollRef}
                className="flex gap-6 overflow-x-auto snap-x snap-mandatory pb-6 pt-4 px-4 sm:px-0 scroll-pl-4 sm:scroll-pl-0 sm:gap-8 lg:gap-12"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', WebkitOverflowScrolling: 'touch' }}
            >
                {slides.map(({ post, set }, index) => {
                    // 무한 순환용 복제본(앞·뒤 세트)은 보조기술(aria-hidden)·키보드(tabIndex -1)에서 제외.
                    // 복제 카드도 화면에 보이므로 inert는 쓰지 않음 (inert는 클릭·터치까지 막음)
                    const isClone = set !== 'main';
                    return (
                    <div 
                        key={`${set}-${post.id}`} 
                        className="w-[82vw] flex-shrink-0 snap-start sm:w-[calc(50%-16px)] lg:w-[calc(33.333%-32px)] lg:flex-shrink-0"
                        aria-hidden={isClone || undefined}
                    >
                        <Link href={post.href} className="group/card block h-full" tabIndex={isClone ? -1 : undefined}>
                            <article className="flex h-full flex-col rounded-zi-card border border-zi-line bg-white p-3 sm:p-4 transition-shadow group-hover/card:shadow-md">
                                {/* 이미지 영역 */}
                                <div 
                                    className={`relative mb-4 sm:mb-6 aspect-[4/3] overflow-hidden rounded-zi-card ${placeholderClasses[index % 3]}`}
                                >
                                    {post.thumbnailUrl ? (
                                        <>
                                            {/* Blurred ambient background */}
                                            <Image
                                                src={cardImageSrc(post.thumbnailUrl)}
                                                alt=""
                                                fill
                                                sizes="10px"
                                                className="object-cover blur-md scale-110 opacity-30 select-none pointer-events-none"
                                            />
                                            {/* Sharp foreground image using object-contain */}
                                            <Image
                                                src={cardImageSrc(post.thumbnailUrl)}
                                                alt={post.title}
                                                fill
                                                sizes="(max-width: 640px) 80vw, (max-width: 1024px) 50vw, 33vw"
                                                className="object-contain p-2 transition-all duration-500 group-hover/card:scale-105"
                                            />
                                        </>
                                    ) : (
                                        <div className="h-full w-full transition-all duration-500 group-hover/card:scale-105" />
                                    )}
                                    {post.sponsoredBadge && (
                                        <span className="absolute top-2 right-2 z-10 rounded-full border border-zi-sponsor-foreground/20 bg-zi-sponsor/90 px-2 py-0.5 text-[11px] font-bold tracking-wider text-zi-sponsor-foreground backdrop-blur-sm">
                                            {post.sponsoredBadge}
                                        </span>
                                    )}
                                </div>

                                {/* 카테고리 레이블 */}
                                <span className="mb-2 sm:mb-3 text-zi-label font-semibold uppercase tracking-widest text-zi-blue text-[11px]">
                                    {post.industryName}
                                </span>

                                {/* 제목 */}
                                <h3 className="font-serif mb-3 sm:mb-4 text-[17px] sm:text-zi-headline-lg font-semibold leading-tight transition-colors group-hover/card:text-zi-blue">
                                    {post.title}
                                </h3>

                                {/* 요약 */}
                                <p className="line-clamp-3 text-[13px] sm:text-zi-body-md text-zi-on-surface-variant leading-relaxed">
                                    {post.summary?.split(/(\*\*.*?\*\*)/).map((part, i) => 
                                        part.startsWith('**') && part.endsWith('**') 
                                             ? <strong key={i} className="font-bold text-zi-primary">{part.slice(2, -2)}</strong>
                                            : part
                                    )}
                                </p>

                                {/* 메타 정보 */}
                                <div className="mt-auto flex items-center justify-between border-t border-zi-divider pt-4 text-zi-caption text-zi-text-meta mt-4">
                                    <span className="truncate pr-2">{post.author?.name || post.authorName || '진사이트 편집부'}</span>
                                    <time
                                        dateTime={new Date(post.publishedAt || post.createdAt).toISOString()}
                                        className="shrink-0 whitespace-nowrap"
                                    >
                                        {new Date(post.publishedAt || post.createdAt).toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Seoul' }).replace(/\. /g, '.').replace(/\.$/, '')}
                                    </time>
                                </div>
                            </article>
                        </Link>
                    </div>
                    );
                })}
            </div>

            {/* 모바일 전용 dot indicator (기사가 2개 이상일 때만 표시) */}
            {showControls && (
                <div className="flex justify-center mt-1 lg:hidden">
                    {posts.map((_, i) => (
                        <button
                            key={i}
                            onClick={() => {
                                if (scrollRef.current) {
                                    const step = getStep();
                                    if (step > 0) {
                                        const middleStart = posts.length * step;
                                        scrollRef.current.scrollTo({ left: middleStart + i * step, behavior: 'smooth' });
                                    }
                                }
                            }}
                            className="flex h-8 items-center justify-center px-2"
                            aria-label={`슬라이드 ${i + 1}로 이동`}
                            aria-current={i === activeIndex || undefined}
                        >
                            {/* 점 자체는 작게 두고 버튼 영역을 넓혀 터치 대상 확보 */}
                            <span
                                className={`block h-1.5 rounded-full transition-all duration-300 ${
                                    i === activeIndex
                                        ? 'w-6 bg-zi-brand'
                                        : 'w-1.5 bg-zi-outline-variant'
                                }`}
                            />
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
