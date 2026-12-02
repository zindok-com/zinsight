'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MapPin, LayoutGrid } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Region {
    id: number;
    name: string;
    slug: string;
}

interface MagazineSubNavbarProps {
    regions?: Region[];
}

export function MagazineSubNavbar({ regions = [] }: MagazineSubNavbarProps) {
    const pathname = usePathname();

    // 경로가 /magazine 으로 시작하는 페이지에서만 노출
    if (!pathname.startsWith('/magazine')) {
        return null;
    }

    // 경로 매칭 활성 판단
    const isHomeActive = pathname === '/magazine';
    
    // 현재 접속한 지자체 지면 확인 (/magazine/local/[regionSlug])
    const currentRegionSlug = pathname.startsWith('/magazine/local/') && pathname !== '/magazine/local'
        ? pathname.split('/')[3]
        : null;

    return (
        <nav data-nosnippet aria-label="매거진 서브 네비게이션" className="hidden md:block sticky top-16 sm:top-20 z-40 w-full border-b border-zi-divider/80 bg-white/95 backdrop-blur-md transition-all duration-200 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
            <div className="mx-auto flex max-w-zi-container items-center px-3 sm:px-6">
                {/* 수평 스크롤 탭 컨테이너 (스크롤바 완전 숨김 및 부드러운 터치 스크롤) */}
                <div 
                    className="flex items-center gap-1.5 sm:gap-2 py-2 sm:py-2.5 overflow-x-auto whitespace-nowrap text-[12px] sm:text-sm font-ui-label font-medium w-full [&::-webkit-scrollbar]:hidden pr-4 sm:pr-0"
                    style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', WebkitOverflowScrolling: 'touch' }}
                >
                    
                    {/* 1. 매거진 포털 홈 */}
                    <Link
                        href="/magazine"
                        className={cn(
                            'flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full transition-all duration-150 active:scale-95 shrink-0 border text-[11px] sm:text-xs',
                            isHomeActive
                                ? 'bg-zi-brand border-zi-brand text-white font-bold shadow-xs'
                                : 'bg-zi-tint border-zi-line/80 text-zi-text-sub hover:text-zi-brand hover:bg-zi-chip'
                        )}
                    >
                        <LayoutGrid className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        <span>매거진 홈</span>
                    </Link>

                    {/* 2. 지역 지면 탭 칩 (경계선으로 분리) */}
                    {regions.length > 0 && (
                        <div className="flex items-center gap-1 sm:gap-1.5 pl-1.5 sm:pl-2 ml-0.5 sm:ml-1 border-l border-zi-line shrink-0">
                            {regions.map((reg) => {
                                const isThisRegion = currentRegionSlug === reg.slug;
                                return (
                                    <Link
                                        key={reg.id}
                                        href={`/magazine/local/${reg.slug}`}
                                        className={cn(
                                            'flex items-center gap-1 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full transition-all duration-150 active:scale-95 shrink-0 border text-[11px] sm:text-xs',
                                            isThisRegion
                                                ? 'bg-rose-50 border-rose-300 text-rose-700 font-bold shadow-xs'
                                                : 'bg-white border-zi-line text-zi-text-sub hover:text-rose-700 hover:border-rose-200 hover:bg-rose-50/40'
                                        )}
                                    >
                                        <MapPin className={cn("w-2.5 h-2.5 sm:w-3 sm:h-3", isThisRegion ? "text-rose-600" : "text-zi-text-meta")} />
                                        <span>{reg.name} 지면</span>
                                    </Link>
                                );
                            })}
                        </div>
                    )}

                </div>
            </div>
        </nav>
    );
}
