'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { siteConfig } from '@/config/site';
import { getAboutLink, getMainMenu, type NavLink } from '@/config/navigation';

interface PublicNavbarProps {
    regions?: Array<{ id: number | string; name: string; slug: string }>;
}

const aboutLink = getAboutLink();

function externalProps(link: NavLink) {
    return link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {};
}

/**
 * 공개 화면 머리글: 윗줄(로고·소개 문구·검색) + 메뉴줄.
 * 메뉴줄만 화면 위에 고정된다(높이 44px, sm 이상 51px). 아래에 붙는 고정 요소는 이 높이에 맞출 것.
 * 메뉴 문구와 순서는 src/config/navigation.ts getMainMenu
 */
export function PublicNavbar({ regions = [] }: PublicNavbarProps) {
    const pathname = usePathname();
    const [isOpen, setIsOpen] = useState(false);
    const [isStuck, setIsStuck] = useState(false);
    const headerRef = useRef<HTMLElement>(null);
    const menuButtonRef = useRef<HTMLButtonElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const activeLinkRef = useRef<HTMLAnchorElement>(null);

    const { articles, companies } = getMainMenu(regions);

    // 가장 길게 맞는 주소 하나만 현재 메뉴로 표시 (안양 기사에서는 '전체 기사'가 아니라 '안양')
    const activeHref = [...articles, ...companies]
        .filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`))
        .sort((a, b) => b.href.length - a.href.length)[0]?.href;

    // 윗줄이 화면 밖으로 나가면 메뉴줄에 작은 로고를 보인다
    useEffect(() => {
        const header = headerRef.current;
        if (!header) return;
        const observer = new IntersectionObserver(([entry]) => setIsStuck(!entry.isIntersecting));
        observer.observe(header);
        return () => observer.disconnect();
    }, []);

    // 휴대폰에서 현재 메뉴가 가려져 있으면 메뉴줄 안에서만 옆으로 옮긴다
    useEffect(() => {
        const link = activeLinkRef.current;
        const row = link?.closest('nav');
        if (!link || !row || row.scrollWidth <= row.clientWidth) return;
        row.scrollLeft = link.offsetLeft - (row.clientWidth - link.offsetWidth) / 2;
    }, [activeHref, isStuck]);

    // 메뉴 열릴 때 body 스크롤 잠금, 닫기 버튼으로 포커스 이동, Esc로 닫기
    useEffect(() => {
        if (!isOpen) return;
        document.body.style.overflow = 'hidden';
        closeButtonRef.current?.focus();
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setIsOpen(false);
        };
        document.addEventListener('keydown', onKeyDown);
        const menuButton = menuButtonRef.current;
        return () => {
            document.body.style.overflow = '';
            document.removeEventListener('keydown', onKeyDown);
            menuButton?.focus();
        };
    }, [isOpen]);

    // 경로 변경 시 메뉴 닫기
    useEffect(() => {
        setIsOpen(false);
    }, [pathname]);

    const menuLink = (link: NavLink) => {
        const active = link.href === activeHref;
        return (
            <Link
                key={link.href}
                ref={active ? activeLinkRef : undefined}
                href={link.href}
                aria-current={pathname === link.href ? 'page' : undefined}
                className={cn('flex h-full shrink-0 items-center hover:text-zi-brand', active ? 'text-zi-brand' : 'text-zi-text')}
            >
                {link.label}
            </Link>
        );
    };

    return (
        <>
            {/* data-nosnippet: 메뉴 글자가 검색 결과 설명(스니펫)에 섞이지 않게 */}
            <header ref={headerRef} data-nosnippet className="w-full bg-white">
                <div className="mx-auto flex h-14 max-w-zi-container items-center px-4 sm:h-20 sm:px-6">
                    <Link href="/" className="font-brand text-[26px] font-bold tracking-[-0.05em] text-zi-primary sm:text-[36px]">
                        {siteConfig.brand.name}
                    </Link>
                    <span className="ml-4 hidden border-l border-zi-line pl-4 text-[14px] text-zi-text-sub md:block">
                        지역 기업을 취재하고 소개하는 기업 미디어
                    </span>
                    <div className="ml-auto flex items-center sm:gap-2">
                        <Link href={aboutLink.href} {...externalProps(aboutLink)} className="hidden px-2 py-3 text-[14px] text-zi-text-sub hover:text-zi-brand sm:block">
                            {aboutLink.label}
                        </Link>
                        <Link href="/companies" aria-label="기업 검색" title="기업 검색" className="flex h-11 w-11 items-center justify-center text-zi-primary hover:text-zi-brand sm:-mr-2.5">
                            <Search className="h-[22px] w-[22px]" aria-hidden="true" />
                        </Link>
                        <button
                            ref={menuButtonRef}
                            type="button"
                            className="-mr-2.5 flex h-11 w-11 items-center justify-center text-zi-primary sm:hidden"
                            onClick={() => setIsOpen(true)}
                            aria-label="메뉴 열기"
                            aria-expanded={isOpen}
                            aria-controls="mobile-nav-drawer"
                        >
                            <Menu className="h-6 w-6" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            </header>

            <div data-nosnippet className="sticky top-0 z-40 w-full border-b-2 border-zi-navy bg-white sm:border-b-0">
                <div className="mx-auto max-w-zi-container sm:px-6">
                    <nav
                        aria-label="주 메뉴"
                        className="relative flex h-[42px] items-center gap-5 overflow-x-auto whitespace-nowrap border-t border-zi-line px-4 text-[16px] font-semibold [scrollbar-width:none] sm:h-[51px] sm:gap-8 sm:border-b-[3px] sm:border-b-zi-navy sm:px-0 sm:text-[17px] [&::-webkit-scrollbar]:hidden"
                    >
                        {isStuck && (
                            <Link href="/" aria-label={`${siteConfig.brand.name} 홈`} className="flex h-full shrink-0 items-center font-brand text-[19px] font-bold tracking-[-0.05em] text-zi-primary sm:text-[22px]">
                                {siteConfig.brand.name}
                            </Link>
                        )}
                        {articles.map(menuLink)}
                        <span aria-hidden="true" className="h-[15px] w-px shrink-0 bg-zi-text-meta/40" />
                        {companies.map(menuLink)}
                    </nav>
                </div>
            </div>

            {/* 휴대폰 서랍 메뉴 */}
            {isOpen && (
                <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm sm:hidden" onClick={() => setIsOpen(false)} aria-hidden="true" />
            )}
            {isOpen && (
                <div
                    id="mobile-nav-drawer"
                    data-nosnippet
                    role="dialog"
                    aria-modal="true"
                    aria-label="사이트 메뉴"
                    className="drawer-slide-in fixed right-0 top-0 z-50 flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-2xl sm:hidden"
                >
                    <div className="flex items-center justify-between border-b border-zi-line py-2 pl-6 pr-3">
                        <span className="font-brand text-xl font-bold tracking-[-0.05em] text-zi-primary">{siteConfig.brand.name}</span>
                        <button
                            ref={closeButtonRef}
                            type="button"
                            className="flex h-11 w-11 items-center justify-center text-zi-outline"
                            onClick={() => setIsOpen(false)}
                            aria-label="메뉴 닫기"
                        >
                            <X className="h-5 w-5" aria-hidden="true" />
                        </button>
                    </div>
                    <nav aria-label="전체 메뉴" className="flex flex-col divide-y divide-zi-line overflow-y-auto px-6">
                        {[...articles, ...companies, aboutLink].map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                {...externalProps(link)}
                                aria-current={pathname === link.href ? 'page' : undefined}
                                className={cn('flex min-h-[52px] items-center text-[17px] font-semibold', link.href === activeHref ? 'text-zi-brand' : 'text-zi-text')}
                            >
                                {link.label}
                            </Link>
                        ))}
                    </nav>
                </div>
            )}
        </>
    );
}
