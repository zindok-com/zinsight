import Link from 'next/link';
import { ArrowLeft, Download, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { OrgAdminTabs, type OrgAdminTab } from './OrgAdminTabs';

interface Props {
    org: { id: number; name: string; slug: string | null; regionName?: string | null; isFeatured?: boolean };
    active: OrgAdminTab;
    unreadLeads?: number;
    /** 이름 아래 한 줄 설명 (없으면 ID·Slug) */
    description?: React.ReactNode;
    /** 이 화면에만 있는 버튼 (예: CSV) */
    actions?: React.ReactNode;
}

const ACTION_CLASS = 'gap-1.5 text-xs';

/** 조직 관리 화면(프로필·카드·통계·연락처) 공통 머리글 + 탭 */
export function OrgAdminHeader({ org, active, unreadLeads, description, actions }: Props) {
    const publicPath = `/companies/${encodeURIComponent(org.slug || String(org.id))}`;
    return (
        <>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card border rounded-xl p-4 shadow-sm">
                <div className="flex min-w-0 items-center gap-3">
                    <Button asChild variant="outline" size="icon" className="h-9 w-9 shrink-0">
                        <Link href="/admin/companies" aria-label="조직 목록으로">
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                    </Button>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-xl font-bold tracking-tight">{org.name}</h1>
                            {org.regionName !== undefined && (
                                <Badge variant="outline" className="text-xs bg-muted">
                                    {org.regionName || '지역 미지정'}
                                </Badge>
                            )}
                            {org.isFeatured && <Badge className="bg-amber-500 hover:bg-amber-600 text-white text-xs border-0">★ 주요 추천 조직</Badge>}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            {description ?? `ID: ${org.id}${org.slug ? ` · Slug: /${org.slug}` : ''}`}
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {actions}
                    {/* AEO 검증(aeo-check)용 이 조직 데이터: 프로필 사실·공식 채널·공개 기사 */}
                    <Button asChild variant="ghost" size="sm" className={`${ACTION_CLASS} text-muted-foreground`}>
                        <a href={`/admin/companies/aeo-export?format=json&id=${org.id}`} download title="AEO 검증용 조직 데이터 (JSON): 프로필·공식 채널·공개 기사">
                            <Download className="h-3.5 w-3.5" />
                            AEO 데이터
                        </a>
                    </Button>
                    <Button asChild variant="outline" size="sm" className={ACTION_CLASS}>
                        <a href={publicPath} target="_blank" rel="noreferrer">
                            <ExternalLink className="h-3.5 w-3.5" />
                            프로필 보기
                        </a>
                    </Button>
                    <Button asChild variant="outline" size="sm" className={ACTION_CLASS}>
                        {/* 공개 카드면 실제 주소로, 비공개면 관리자 미리보기로 */}
                        <a href={`${publicPath}/links/preview`} target="_blank" rel="noreferrer">
                            <ExternalLink className="h-3.5 w-3.5" />
                            카드 보기
                        </a>
                    </Button>
                </div>
            </div>
            <OrgAdminTabs orgId={org.id} active={active} unreadLeads={unreadLeads} />
        </>
    );
}
