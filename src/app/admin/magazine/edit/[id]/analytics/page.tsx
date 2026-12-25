import { requireAdminPage } from '@/lib/admin-auth';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/db';
import { getArticleAnalyticsSummary } from '@/actions/admin/analytics-actions';
import { ArticleAnalyticsClient } from './ArticleAnalyticsClient';
import { Card, CardContent } from "@/components/ui/card";

interface PageProps {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ period?: string }>;
}

export default async function ArticleAnalyticsPage({ params, searchParams }: PageProps) {
    await requireAdminPage();
    const { id } = await params;
    const { period } = await searchParams;

    const periodDays = period === 'all' ? 'all' : period === '7' ? 7 : period === '90' ? 90 : 30;

    const post = await prisma.magazinePost.findUnique({
        where: { id: Number(id) },
        select: {
            id: true,
            title: true,
            slug: true,
            deletedAt: true,
        },
    });
    if (!post || post.deletedAt) notFound();

    const data = await getArticleAnalyticsSummary(Number(id), periodDays);

    return (
        <div className="w-full max-w-[1600px] mx-auto space-y-6 lg:space-y-4 lg:h-[calc(100vh_-_3rem)] lg:h-[calc(100dvh_-_3rem)] lg:flex lg:flex-col">
            <div className="flex items-start justify-between gap-4 flex-wrap lg:shrink-0">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight line-clamp-2">{post.title}</h1>
                    <p className="text-muted-foreground text-sm mt-1">기사 성과 애널리틱스</p>
                </div>
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <Link
                        href="/admin/magazine"
                        className="text-sm text-muted-foreground hover:text-foreground border rounded-md px-3 py-1.5 transition-colors bg-background"
                    >
                        ← 목록으로
                    </Link>
                </div>
            </div>

            <div className="flex gap-2 border-b lg:shrink-0">
                <Link
                    href={`/admin/magazine/edit/${id}`}
                    className="pb-2 px-1 text-sm text-muted-foreground hover:text-foreground"
                >
                    편집
                </Link>
                <span className="pb-2 px-1 text-sm font-semibold border-b-2 border-foreground">
                    애널리틱스
                </span>
            </div>

            {/* lg 이상: 뷰포트 고정 카드 (내부 중앙 컬럼만 스크롤) / 모바일: 자연 높이 + 페이지 스크롤 */}
            <Card className="overflow-visible lg:overflow-hidden lg:flex-1 lg:min-h-0 lg:h-full lg:flex lg:flex-col">
                <CardContent className="pt-6 lg:flex-1 lg:min-h-0 lg:h-full lg:flex lg:flex-col">
                    <ArticleAnalyticsClient data={data} postId={Number(id)} currentPeriod={String(period ?? '30')} />
                </CardContent>
            </Card>
        </div>
    );
}