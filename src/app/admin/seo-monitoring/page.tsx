import { requireAdminPage } from '@/lib/admin-auth';
import { Suspense } from 'react';
import { getSeoMonitoringOverview, getGoogleIndexingReport } from '@/actions/admin/seo-actions';
import { getSiteTrafficAnalytics } from '@/actions/admin/analytics-actions';
import { getVisitorOrgAnalytics } from '@/actions/visitor-org-actions';
import { SeoMonitoringClient } from './SeoMonitoringClient';

export const dynamic = 'force-dynamic';

interface PageProps {
    searchParams: Promise<{ period?: string; tab?: string }>;
}

export default async function SeoMonitoringPage({ searchParams }: PageProps) {
    await requireAdminPage();
    const { period = '30', tab = 'overview' } = await searchParams;
    const periodDays = period === 'all' ? 'all' : Number(period) || 30;

    // 유입·방문자 탭은 GA4 호출이 많아 해당 탭을 열었을 때만 조회
    const isTrafficTab = tab === 'traffic';
    const [overview, indexingReport, traffic, visitors] = await Promise.all([
        getSeoMonitoringOverview(),
        getGoogleIndexingReport(periodDays),
        isTrafficTab ? getSiteTrafficAnalytics(periodDays) : Promise.resolve(null),
        isTrafficTab ? getVisitorOrgAnalytics(periodDays) : Promise.resolve(null),
    ]);

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">검색·AI 최적화 관제</h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        구글 색인 현황, 사이트 유입·실시간 방문자, API 연동 상태를 확인합니다.
                    </p>
                </div>
            </div>

            <Suspense fallback={<div className="p-8 text-center text-muted-foreground">데이터 로딩 중...</div>}>
                <SeoMonitoringClient
                    overview={overview}
                    indexingReport={indexingReport}
                    currentPeriod={period}
                    initialTab={tab}
                    traffic={traffic}
                    visitors={visitors}
                />
            </Suspense>
        </div>
    );
}
