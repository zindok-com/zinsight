import { requireAdminPage } from '@/lib/admin-auth';
import Link from 'next/link';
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
    await requireAdminPage();
    const [{ id: paramId }, { section }] = await Promise.all([params, searchParams]);
    const id = Number(paramId);
    if (!Number.isInteger(id)) notFound();
    const [org, unreadLeads] = await Promise.all([
        prisma.organization.findUnique({ where: { id }, select: { id: true, company_name: true, slug: true, is_featured: true, card_registered_at: true, card_enabled: true, region: { select: { name: true } } } }),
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
            {!org.card_enabled && (
                <p className="max-w-5xl rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
                    {org.card_registered_at ? '비공개 카드입니다. 편집한 내용은 공개한 뒤에 보입니다.' : '카드를 등록하지 않은 회사입니다. 편집은 할 수 있지만 카드는 열리지 않습니다.'}{' '}
                    <Link href="/admin/cards" className="font-semibold underline underline-offset-2">
                        진사이트 카드 관리
                    </Link>
                </p>
            )}
            <CardEditClient organizationId={id} slug={org.slug || ''} initialSection={section} />
        </div>
    );
}
