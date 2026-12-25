import { requireAdminPage } from '@/lib/admin-auth';
import { notFound } from 'next/navigation';
import { getLinkPageLeads } from '@/actions/link-page-lead-actions';
import { LEAD_RETENTION_DAYS } from '@/lib/link-page-lead';
import { OrgAdminHeader } from '../OrgAdminHeader';
import { LeadsClient } from './LeadsClient';

export const dynamic = 'force-dynamic';

interface PageProps {
    params: Promise<{ id: string }>;
}

export default async function OrgLeadsPage({ params }: PageProps) {
    await requireAdminPage();
    const { id } = await params;
    const data = Number.isInteger(Number(id)) ? await getLinkPageLeads(Number(id)) : null;
    if (!data) notFound();

    const unread = data.leads.filter((l) => !l.readAt).length;

    return (
        <div className="space-y-6">
            <OrgAdminHeader
                org={data.org}
                active="leads"
                unreadLeads={unread}
                description={`카드의 ‘연락처 남기기’로 받은 연락처 · 접수일로부터 ${LEAD_RETENTION_DAYS}일 지나면 자동 삭제`}
            />

            <LeadsClient orgId={data.org.id} orgName={data.org.name} leads={data.leads} />
        </div>
    );
}
