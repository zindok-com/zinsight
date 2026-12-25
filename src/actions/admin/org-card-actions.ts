'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/db';

type CardState = { card_registered_at?: Date | null; card_enabled: boolean };

/**
 * 조건(where)에 맞는 조직 하나의 카드 상태를 바꾼다. 맞는 조직이 없으면 false.
 * 프로필 내용이 바뀐 것이 아니므로 sitemap lastmod에 쓰는 수정일은 그대로 둔다
 */
async function updateCardState(organizationId: number, registered: boolean, data: CardState): Promise<boolean> {
    const org = await prisma.organization.findFirst({
        where: { id: Number(organizationId), card_registered_at: registered ? { not: null } : null },
        select: { id: true, slug: true, updated_at: true },
    });
    if (!org) return false;
    await prisma.organization.update({ where: { id: org.id }, data: { ...data, updated_at: org.updated_at } });
    // 카드는 slug와 숫자 ID 주소 모두로 열리므로 둘 다 갱신
    if (org.slug) revalidatePath(`/companies/${org.slug}/links`);
    revalidatePath(`/companies/${org.id}/links`);
    revalidatePath('/admin/cards');
    return true;
}

/** 진사이트 카드 등록. 비공개(준비 중)로 시작한다 */
export async function registerOrganizationCard(organizationId: number) {
    await requireAdmin();
    try {
        const registeredAt = new Date();
        const ok = await updateCardState(organizationId, false, { card_registered_at: registeredAt, card_enabled: false });
        if (!ok) return { success: false as const, error: '이미 등록했거나 찾을 수 없는 회사입니다. 새로고침해 주세요.' };
        return { success: true as const, registeredAt: registeredAt.toISOString() };
    } catch (error) {
        console.error('Failed to register organization card:', error);
        return { success: false as const, error: '카드를 등록하지 못했습니다.' };
    }
}

/** 등록 해제: 목록에서 빼고 비공개로 바꾼다. 링크·디자인 설정과 통계·연락처는 남는다 */
export async function unregisterOrganizationCard(organizationId: number) {
    await requireAdmin();
    try {
        const ok = await updateCardState(organizationId, true, { card_registered_at: null, card_enabled: false });
        if (!ok) return { success: false as const, error: '등록된 카드가 아닙니다. 새로고침해 주세요.' };
        return { success: true as const };
    } catch (error) {
        console.error('Failed to unregister organization card:', error);
        return { success: false as const, error: '카드 등록을 해제하지 못했습니다.' };
    }
}

/** 등록한 카드의 공개·비공개. 비공개면 카드 주소와 카드용 QR이 기업 프로필로 이동한다 */
export async function setOrganizationCardEnabled(organizationId: number, enabled: boolean) {
    await requireAdmin();
    try {
        const ok = await updateCardState(organizationId, true, { card_enabled: enabled === true });
        if (!ok) return { success: false as const, error: '카드를 먼저 등록해 주세요.' };
        return { success: true as const };
    } catch (error) {
        console.error('Failed to change organization card visibility:', error);
        return { success: false as const, error: '카드 공개 상태를 바꾸지 못했습니다.' };
    }
}
