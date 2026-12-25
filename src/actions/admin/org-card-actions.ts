'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/db';

/** 진사이트 카드 공개·비공개. 비공개면 카드 주소와 카드용 QR이 기업 프로필로 이동한다 */
export async function setOrganizationCardEnabled(organizationId: number, enabled: boolean) {
    await requireAdmin();
    try {
        const org = await prisma.organization.findUnique({ where: { id: Number(organizationId) }, select: { id: true, slug: true, updated_at: true } });
        if (!org) return { success: false as const, error: '조직을 찾을 수 없습니다.' };
        await prisma.organization.update({
            where: { id: org.id },
            // 프로필 내용이 바뀐 것이 아니므로 sitemap lastmod에 쓰는 수정일은 그대로 둔다
            data: { card_enabled: enabled === true, updated_at: org.updated_at },
        });
        // 카드는 slug와 숫자 ID 주소 모두로 열리므로 둘 다 갱신
        if (org.slug) revalidatePath(`/companies/${org.slug}/links`);
        revalidatePath(`/companies/${org.id}/links`);
        revalidatePath('/admin/cards');
        return { success: true as const };
    } catch (error) {
        console.error('Failed to change organization card visibility:', error);
        return { success: false as const, error: '카드 공개 상태를 바꾸지 못했습니다.' };
    }
}
