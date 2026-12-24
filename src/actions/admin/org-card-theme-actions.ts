'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/db';
import { normalizeHex, normalizeLeadLabel, toCardTheme, type CardThemeSettings } from '@/lib/card-theme';
import { safeHttpUrl } from '@/lib/utils';

export async function getOrganizationCardTheme(organizationId: number) {
    await requireAdmin();
    try {
        const org = await prisma.organization.findUnique({
            where: { id: organizationId },
            select: { card_theme: true, card_color: true, card_color_sub: true, card_logo_url: true, card_lead_label: true },
        });
        if (!org) return { success: false as const, error: '조직을 찾을 수 없습니다.' };
        const data: CardThemeSettings = {
            theme: toCardTheme(org.card_theme),
            color: org.card_color,
            colorSub: org.card_color_sub,
            logoUrl: org.card_logo_url,
            leadLabel: org.card_lead_label,
        };
        return { success: true as const, data };
    } catch (error) {
        console.error('Failed to load organization card theme:', error);
        return { success: false as const, error: '카드 테마를 불러오지 못했습니다.' };
    }
}

export async function saveOrganizationCardTheme(organizationId: number, input: CardThemeSettings) {
    await requireAdmin();
    try {
        const org = await prisma.organization.findUnique({ where: { id: organizationId }, select: { slug: true, updated_at: true } });
        if (!org) return { success: false as const, error: '조직을 찾을 수 없습니다.' };

        const logo = input?.logoUrl ? safeHttpUrl(String(input.logoUrl).trim()) : null;
        if (input?.logoUrl && (!logo || logo.length > 512)) return { success: false as const, error: '로고 주소를 확인해 주세요.' };
        const data: CardThemeSettings = {
            theme: toCardTheme(input?.theme),
            color: normalizeHex(input?.color),
            colorSub: normalizeHex(input?.colorSub),
            logoUrl: logo ?? null,
            leadLabel: normalizeLeadLabel(input?.leadLabel),
        };
        await prisma.organization.update({
            where: { id: organizationId },
            data: {
                card_theme: data.theme,
                card_color: data.color,
                card_color_sub: data.colorSub,
                card_logo_url: data.logoUrl,
                card_lead_label: data.leadLabel,
                // 카드 디자인은 프로필 내용이 아니므로 sitemap lastmod에 쓰는 수정일은 그대로 둔다
                updated_at: org.updated_at,
            },
        });
        revalidatePath(`/companies/${org.slug || String(organizationId)}/links`);
        return { success: true as const, data };
    } catch (error) {
        console.error('Failed to save organization card theme:', error);
        return { success: false as const, error: '카드 테마 저장 중 오류가 발생했습니다.' };
    }
}
