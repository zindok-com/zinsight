import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { isAdminRequest } from '@/lib/admin-auth';
import { getOrgLinkPage } from '@/lib/org-link-page';
import { normalizeHex, normalizeLeadLabel, toCardTheme } from '@/lib/card-theme';
import { safeHttpUrl } from '@/lib/utils';
import { DefaultLinkPage } from '@/components/public/company-profile/links/DefaultLinkPage';
import { ThemedLinkPage } from '@/components/public/company-profile/links/ThemedLinkPage';

// 관리자만, 통계 없음.
// - theme 값이 있으면 카드 편집의 테마 미리보기(iframe): 저장 전 값을 주소로 받아 그린다
// - 없으면 '카드 보기': 공개 카드는 실제 주소로 보내고, 비공개 카드는 저장된 설정으로 보여 준다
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
    if (!data) notFound();
    if (query.theme === undefined) {
        if (data.cardEnabled) redirect(`/companies/${encodeURIComponent(data.slug)}/links`);
        return (
            <>
                <p className="bg-amber-100 px-4 py-2 text-center text-xs font-semibold text-amber-900">
                    비공개 카드 미리보기 · 관리자에게만 보입니다
                </p>
                {data.cardTheme.theme === 'default' ? <DefaultLinkPage data={data} preview /> : <ThemedLinkPage data={data} preview />}
            </>
        );
    }
    const theme = toCardTheme(query.theme);
    if (theme === 'default') notFound();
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
