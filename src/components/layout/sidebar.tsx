'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
    LayoutDashboard,
    Building2,
    Newspaper,
    Menu,
    Briefcase,
    ShieldCheck,
    ArrowLeftRight,
    Users,
    Image,
    Globe2,
    SearchCheck,
    TrendingUp,
    PlugZap,
    FileBarChart2,
    FileCheck2,
    Sparkles,
    ClipboardList,
    QrCode,
    LogOut,
    type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';

interface NavItem {
    name: string;
    href: string;
    icon: LucideIcon;
    badge?: number;
}

const DASHBOARD_ITEMS: NavItem[] = [
    { name: '대시보드', href: '/admin', icon: LayoutDashboard },
];

// 관제 센터는 한 페이지의 탭 구성이므로 ?tab= 값까지 비교해 현재 탭만 활성 표시
const CONTROL_ITEMS: NavItem[] = [
    { name: '관제 종합 현황', href: '/admin/seo-monitoring?tab=overview', icon: Globe2 },
    { name: '유입·실시간 방문자', href: '/admin/seo-monitoring?tab=traffic', icon: TrendingUp },
    { name: '구글 색인 모니터링', href: '/admin/seo-monitoring?tab=indexing', icon: SearchCheck },
    { name: 'API 연동 진단', href: '/admin/seo-monitoring?tab=apis', icon: PlugZap },
    { name: '애널리틱스 리포트', href: '/admin/analytics/reports', icon: FileBarChart2 },
];

const CONTENT_ITEMS: NavItem[] = [
    { name: '매거진 포스트', href: '/admin/magazine', icon: Newspaper },
    { name: '헤드라인 설정', href: '/admin/magazine/headlines', icon: Sparkles },
    { name: '발행자 관리', href: '/admin/magazine/authors', icon: Users },
    { name: '리포트 신청 목록', href: '/admin/magazine/requests', icon: ClipboardList },
];

const SETTINGS_ITEMS: NavItem[] = [
    { name: '보안 설정', href: '/admin/settings', icon: ShieldCheck },
    { name: '리다이렉트 관리', href: '/admin/settings/redirects', icon: ArrowLeftRight },
];

/** 현재 주소가 메뉴 주소와 같거나 그 하위인지 */
const isUnder = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

export function Sidebar({ pendingSubmissionsCount = 0 }: { pendingSubmissionsCount?: number }) {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    // 키워드·기사 관리·데이터 내보내기는 네이버 기사 수집 제거와 함께 삭제(2026-11)
    const dataItems: NavItem[] = [
        { name: '조직 관리', href: '/admin/companies', icon: Briefcase },
        { name: '진사이트 카드 관리', href: '/admin/cards', icon: QrCode },
        {
            name: '기관 등록 신청',
            href: '/admin/companies/submissions',
            icon: FileCheck2,
            badge: pendingSubmissionsCount > 0 ? pendingSubmissionsCount : undefined,
        },
        { name: '지역(지자체) 관리', href: '/admin/magazine/regions', icon: Building2 },
        { name: '미디어 보관함', href: '/admin/storage', icon: Image },
    ];

    const handleLogout = async () => {
        setLoggingOut(true);
        try {
            const res = await fetch('/api/auth/logout', { method: 'POST' });
            if (!res.ok) throw new Error('logout failed');
            // 화면에 남은 관리자 데이터까지 비우도록 새로 불러옴
            window.location.assign('/login');
        } catch {
            toast.error('로그아웃하지 못했습니다. 다시 시도해 주세요.');
            setLoggingOut(false);
        }
    };

    const allItems = [...DASHBOARD_ITEMS, ...CONTROL_ITEMS, ...CONTENT_ITEMS, ...dataItems, ...SETTINGS_ITEMS];

    // 모바일 메뉴가 열려 있을 때 배경 스크롤 잠금 및 Esc로 닫기
    useEffect(() => {
        if (!mobileMenuOpen) return;
        document.body.style.overflow = 'hidden';
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setMobileMenuOpen(false);
        };
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = '';
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [mobileMenuOpen]);

    const renderNavItems = (items: NavItem[]) => (
        <div className="space-y-1">
            {items.map((item) => {
                const [itemBaseHref, itemQuery] = item.href.split('?');
                const itemTab = itemQuery ? new URLSearchParams(itemQuery).get('tab') : null;
                const isActive = itemTab
                    ? pathname === itemBaseHref && (searchParams.get('tab') ?? 'overview') === itemTab
                    : pathname === itemBaseHref || (
                    itemBaseHref !== '/admin' &&
                    isUnder(pathname, itemBaseHref) &&
                    // 다른 묶음에 있는 하위 메뉴(예: 지역 관리)까지 비교해야 두 메뉴가 함께 켜지지 않는다
                    !allItems.some(other => {
                        const otherBase = other.href.split('?')[0];
                        return otherBase !== itemBaseHref &&
                            isUnder(pathname, otherBase) &&
                            otherBase.length > itemBaseHref.length;
                    })
                );
                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                            "flex items-center justify-between gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                            isActive
                                ? "bg-slate-700 text-white"
                                : "text-slate-300 hover:bg-slate-800 hover:text-white"
                        )}
                        onClick={() => setMobileMenuOpen(false)}
                        aria-current={isActive ? 'page' : undefined}
                    >
                        <span className="flex items-center gap-3 min-w-0">
                            <item.icon className="h-4 w-4 shrink-0" />
                            <span className="truncate">{item.name}</span>
                        </span>
                        {item.badge != null && item.badge > 0 && (
                            <span className="inline-flex items-center justify-center px-1.5 py-0.5 text-[11px] font-bold leading-none text-white bg-rose-500 rounded-full shrink-0">
                                {item.badge}
                            </span>
                        )}
                    </Link>
                );
            })}
        </div>
    );

    return (
        <>
            {/* Mobile Menu Button */}
            <div className="md:hidden sticky top-0 z-30 bg-white p-4 border-b flex items-center justify-between">
                <Link href="/" className="font-bold text-lg hover:text-slate-600 transition-colors">
                    진사이트
                </Link>
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    aria-label={mobileMenuOpen ? '관리자 메뉴 닫기' : '관리자 메뉴 열기'}
                    aria-expanded={mobileMenuOpen}
                    aria-controls="admin-sidebar"
                >
                    <Menu />
                </Button>
            </div>

            {/* Sidebar Container */}
            <aside id="admin-sidebar" className={cn(
                "bg-slate-900 text-white flex flex-col fixed inset-y-0 left-0 z-50 w-64 transition-[transform,visibility] duration-300 ease-in-out md:translate-x-0 md:visible md:static md:flex md:flex-col md:self-stretch md:min-h-screen",
                mobileMenuOpen ? "translate-x-0" : "-translate-x-full invisible"
            )}>
                <div className="p-6 border-b border-slate-700">
                    <Link href="/" className="hover:text-slate-300 transition-colors block">
                        <span className="block text-2xl font-bold tracking-tight">진사이트</span>
                    </Link>
                    <p className="text-xs text-slate-400 mt-1">관리자</p>
                </div>

                <nav className="flex-1 p-4 space-y-5 overflow-y-auto">
                    {renderNavItems(DASHBOARD_ITEMS)}

                    <div>
                        <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5 px-3">
                            관제 · 애널리틱스
                        </p>
                        {renderNavItems(CONTROL_ITEMS)}
                    </div>

                    <div>
                        <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5 px-3">
                            콘텐츠 (매거진)
                        </p>
                        {renderNavItems(CONTENT_ITEMS)}
                    </div>

                    <div>
                        <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5 px-3">
                            데이터 (기업 프로필 · 보관함)
                        </p>
                        {renderNavItems(dataItems)}
                    </div>

                    <div>
                        <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5 px-3">
                            설정
                        </p>
                        {renderNavItems(SETTINGS_ITEMS)}
                    </div>
                </nav>

                <div className="p-4 border-t border-slate-700 text-xs text-slate-500 text-center">
                    <button
                        type="button"
                        onClick={handleLogout}
                        disabled={loggingOut}
                        className="mb-3 flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white disabled:opacity-50"
                    >
                        <LogOut className="h-4 w-4 shrink-0" />
                        로그아웃
                    </button>
                    v3.2.0 (SEO·AEO Edition)
                </div>
            </aside>

            {/* Overlay for mobile */}
            {mobileMenuOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 md:hidden"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-hidden="true"
                />
            )}
        </>
    );
}
