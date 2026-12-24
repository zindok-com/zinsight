'use server';

import { requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/db';

export async function getDashboardStats() {
    await requireAdmin();
    const [
        regionCount,
        organizationCount,
        magazinePostCount,
        draftCount,
        pendingSubmissionCount,
        pendingRequestCount,
        recentPosts,
    ] = await Promise.all([
        prisma.region.count({ where: { isActive: true } }),
        prisma.organization.count(),
        prisma.magazinePost.count({ where: { status: 'PUBLISHED', deletedAt: null } }),
        prisma.magazinePost.count({ where: { status: 'DRAFT', deletedAt: null } }),
        prisma.organizationSubmission.count({ where: { status: 'PENDING' } }),
        prisma.consultingRequest.count({ where: { status: 'PENDING' } }),
        prisma.magazinePost.findMany({
            where: { status: 'PUBLISHED', deletedAt: null },
            orderBy: { publishedAt: 'desc' },
            take: 5,
            select: { id: true, title: true, publishedAt: true, category: { select: { name: true } } },
        }),
    ]);

    return {
        regionCount,
        organizationCount,
        magazinePostCount,
        draftCount,
        pendingSubmissionCount,
        pendingRequestCount,
        recentPosts,
    };
}
