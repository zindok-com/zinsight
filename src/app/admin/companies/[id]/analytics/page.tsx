import { requireAdminPage } from '@/lib/admin-auth';
import { notFound } from 'next/navigation';
import { getOrgAnalyticsSummary } from '@/actions/admin/analytics-actions';
import { OrgAnalyticsClient } from './OrgAnalyticsClient';
import { countUnreadLinkPageLeads } from '@/actions/link-page-lead-actions';
import { OrgAdminHeader } from '../OrgAdminHeader';

interface PageProps {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ period?: string }>;
}

export default async function OrgAnalyticsPage({ params, searchParams }: PageProps) {
    await requireAdminPage();
    const { id } = await params;
    const { period } = await searchParams;

    const periodDays = period === 'all' ? 'all' : period === '7' ? 7 : period === '90' ? 90 : 30;
    const [data, unreadLeads] = await Promise.all([
        getOrgAnalyticsSummary(Number(id), periodDays),
        countUnreadLinkPageLeads(Number(id)),
    ]);
    if (!data) notFound();

    return (
        <div className="space-y-6">
            <OrgAdminHeader org={data.org} active="analytics" unreadLeads={unreadLeads} />

            <OrgAnalyticsClient data={data} orgId={Number(id)} currentPeriod={String(period ?? '30')} />
        </div>
    );
}