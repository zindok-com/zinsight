import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { countUnreadLinkPageLeads } from '@/actions/link-page-lead-actions';
import { OrgAdminHeader } from '../OrgAdminHeader';
import { CardEditClient } from './CardEditClient';

export const dynamic = 'force-dynamic';

interface PageProps {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ section?: string }>;
}

/** 진사이트 카드(/companies/[slug]/links) 편집: 링크 순서·노출·형태, 디자인 테마 */
export default async function OrgCardPage({ params, searchParams }: PageProps) {
    const [{ id: paramId }, { section }] = await Promise.all([params, searchParams]);
    const id = Number(paramId);
    if (!Number.isInteger(id)) notFound();
    const [org, unreadLeads] = await Promise.all([
        prisma.organization.findUnique({ where: { id }, select: { id: true, company_name: true, slug: true, is_featured: true, region: { select: { name: true } } } }),
        countUnreadLinkPageLeads(id),
    ]);
    if (!org) notFound();

    return (
        <div className="space-y-6 pb-16">
            <OrgAdminHeader
                org={{ id, name: org.company_name, slug: org.slug, regionName: org.region?.name ?? null, isFeatured: org.is_featured }}
                active="card"
                unreadLeads={unreadLeads}
            />
            <CardEditClient organizationId={id} slug={org.slug || ''} initialSection={section} />
        </div>
    );
}
