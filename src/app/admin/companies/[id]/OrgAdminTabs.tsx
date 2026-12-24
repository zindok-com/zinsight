import Link from 'next/link';
import { BarChart3, Edit, Inbox, Link2, Smartphone } from 'lucide-react';

export type OrgAdminTab = 'edit' | 'card' | 'analytics' | 'link-analytics' | 'leads';

const TABS: Array<{ tab: OrgAdminTab; label: string; path: string; icon: React.ReactNode }> = [
    { tab: 'edit', label: '프로필 편집', path: '', icon: <Edit className="w-3.5 h-3.5" /> },
    { tab: 'card', label: '카드 편집', path: '/card', icon: <Smartphone className="w-3.5 h-3.5 text-blue-600" /> },
    { tab: 'analytics', label: '프로필 통계', path: '/analytics', icon: <BarChart3 className="w-3.5 h-3.5 text-emerald-600" /> },
    { tab: 'link-analytics', label: '카드 통계', path: '/link-analytics', icon: <Link2 className="w-3.5 h-3.5 text-indigo-600" /> },
    { tab: 'leads', label: '받은 연락처', path: '/leads', icon: <Inbox className="w-3.5 h-3.5 text-amber-600" /> },
];

/** 조직 관리 화면 공통 탭. OrgAdminHeader 안에서 쓴다 */
export function OrgAdminTabs({ orgId, active, unreadLeads }: { orgId: number | string; active: OrgAdminTab; unreadLeads?: number }) {
    return (
        <nav aria-label="조직 관리" className="flex gap-1.5 sm:gap-3 border-b overflow-x-auto">
            {TABS.map(({ tab, label, path, icon }) => {
                const isActive = tab === active;
                return (
                    <Link
                        key={tab}
                        href={`/admin/companies/${orgId}${path}`}
                        aria-current={isActive ? 'page' : undefined}
                        className={`h-10 sm:px-1 text-[13px] sm:text-sm border-b-2 flex shrink-0 items-center gap-1.5 whitespace-nowrap ${
                            isActive ? 'border-foreground font-semibold' : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        {/* 휴대폰에서는 탭이 한 줄에 최대한 들어가도록 아이콘을 숨김 */}
                        <span className="hidden sm:inline-flex">{icon}</span>
                        {label}
                        {tab === 'leads' && !!unreadLeads && (
                            <span className="ml-0.5 rounded-full bg-amber-500 px-1.5 text-[10px] font-bold leading-4 text-white tabular-nums" aria-label={`새 접수 ${unreadLeads}건`}>
                                {unreadLeads}
                            </span>
                        )}
                    </Link>
                );
            })}
        </nav>
    );
}
