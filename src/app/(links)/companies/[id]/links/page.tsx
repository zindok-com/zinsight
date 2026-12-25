import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getOrgLinkPage } from '@/lib/org-link-page';
import { DefaultLinkPage } from '@/components/public/company-profile/links/DefaultLinkPage';
import { ThemedLinkPage } from '@/components/public/company-profile/links/ThemedLinkPage';
import { siteConfig } from '@/config/site';

// 링크 페이지는 사이트 공통 헤더·푸터 없이 단독 화면으로 렌더링 (명함 QR·SNS 프로필 링크용)
export const revalidate = 300;

interface PageProps {
    params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { id } = await params;
    const data = await getOrgLinkPage(decodeURIComponent(id));
    if (!data) return { title: '링크를 찾을 수 없습니다', robots: { index: false, follow: false } };
    // 브라우저 제목·공유 카드 제목 모두 '{조직명} | 진사이트' (template 대신 absolute로 같은 문장)
    const title = `${data.name} | ${siteConfig.brand.name}`;
    const description = data.tagline ?? `${data.name}의 홈페이지·SNS·소식을 한곳에 모은 ${siteConfig.card.displayName}입니다.`;
    return {
        title: { absolute: title },
        description,
        // 검색 색인 제외 (프로필 페이지가 대표 문서), 링크는 따라가도록 follow
        robots: { index: false, follow: true },
        openGraph: { title, description, type: 'website', siteName: siteConfig.brand.name, locale: 'ko_KR' },
        twitter: { card: 'summary', title, description },
    };
}

export default async function OrgLinksPage({ params }: PageProps) {
    const { id } = await params;
    const data = await getOrgLinkPage(decodeURIComponent(id));
    if (!data) notFound();
    // 카드는 유료 상품: 공개하지 않은 회사는 기업 프로필로 보낸다 (다시 켤 수 있으므로 영구 이동이 아닌 임시 이동)
    if (!data.cardEnabled) redirect(`/companies/${encodeURIComponent(data.slug)}`);
    if (data.cardTheme.theme !== 'default') return <ThemedLinkPage data={data} />;

    return <DefaultLinkPage data={data} />;
}
