import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isAdminRequest } from '@/lib/admin-auth';
import { getOrgLinkPage } from '@/lib/org-link-page';
import { normalizeHex, normalizeLeadLabel, toCardTheme } from '@/lib/card-theme';
import { safeHttpUrl } from '@/lib/utils';
import { ThemedLinkPage } from '@/components/public/company-profile/links/ThemedLinkPage';

// 관리자 화면의 카드 테마 미리보기(iframe). 저장 전 값을 주소로 받아 그린다. 관리자만, 통계 없음
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '카드 테마 미리보기', robots: { index: false, follow: false } };

interface PageProps {
    params: Promise<{ id: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CardThemePreviewPage({ params, searchParams }: PageProps) {
    if (!(await isAdminRequest())) notFound();
    const [{ id }, query] = await Promise.all([params, searchParams]);
    const data = await getOrgLinkPage(decodeURIComponent(id));
    const theme = toCardTheme(query.theme);
    if (!data || theme === 'default') notFound();
    return (
        <ThemedLinkPage
            preview
            data={{
                ...data,
                cardTheme: {
                    theme,
                    color: normalizeHex(query.color),
                    colorSub: normalizeHex(query.sub),
                    logoUrl: safeHttpUrl(typeof query.logo === 'string' ? query.logo : null) ?? null,
                    leadLabel: normalizeLeadLabel(query.lead),
                },
            }}
        />
    );
}
