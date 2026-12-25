import { requireAdminPage } from '@/lib/admin-auth';
import { getDashboardStats } from "@/actions/dashboard-actions";
import { getDashboardAnalytics } from "@/actions/admin/analytics-actions";
import { formatMagazineDate } from "@/lib/magazine-date";
import { ArrowRight, ChevronRight, Plus, SearchCheck, TrendingUp } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const dynamic = 'force-dynamic';

export default async function Home() {
    await requireAdminPage();
    const [stats, analytics] = await Promise.all([
        getDashboardStats(),
        getDashboardAnalytics(7),
    ]);

    const { summary } = analytics;

    const metrics = [
        { label: '방문자', value: summary.totalDau.toLocaleString(), note: '일별 방문자 합계' },
        { label: '방문 횟수', value: summary.totalImpressions.toLocaleString(), note: '세션 수' },
        { label: '페이지 조회', value: summary.totalViews.toLocaleString(), note: '전체 페이지 조회수' },
        { label: '방문당 조회', value: `${summary.viewsPerSession}페이지`, note: '한 번 방문해 본 페이지 수' },
    ];

    const tasks = [
        { label: '기관 등록 신청 검토', count: stats.pendingSubmissionCount, href: '/admin/companies/submissions' },
        { label: '리포트 신청 대기', count: stats.pendingRequestCount, href: '/admin/magazine/requests' },
        { label: '발행 전 초안', count: stats.draftCount, href: '/admin/magazine' },
    ];

    const totals = [
        { label: '공개 기사', count: stats.magazinePostCount, href: '/admin/magazine' },
        { label: '등록 조직', count: stats.organizationCount, href: '/admin/companies' },
        { label: '운영 지역', count: stats.regionCount, href: '/admin/magazine/regions' },
    ];

    return (
        <div className="space-y-8 pb-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">대시보드</h1>
                    <p className="text-muted-foreground">처리할 일과 최근 7일 방문 현황입니다.</p>
                </div>
                <Button asChild className="bg-indigo-600 hover:bg-indigo-700">
                    <Link href="/admin/magazine/new">
                        <Plus className="w-4 h-4 mr-2" /> 새 포스트 등록
                    </Link>
                </Button>
            </div>

            <section aria-labelledby="dash-traffic" className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 id="dash-traffic" className="text-lg font-bold">최근 7일 방문</h2>
                    <div className="flex flex-wrap gap-1">
                        <Button asChild variant="ghost" size="sm" className="text-indigo-600">
                            <Link href="/admin/seo-monitoring?tab=traffic">
                                <TrendingUp className="w-4 h-4 mr-1.5" /> 유입·실시간 방문자
                            </Link>
                        </Button>
                        <Button asChild variant="ghost" size="sm" className="text-indigo-600">
                            <Link href="/admin/seo-monitoring?tab=indexing">
                                <SearchCheck className="w-4 h-4 mr-1.5" /> 구글 색인
                            </Link>
                        </Button>
                    </div>
                </div>
                <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    {metrics.map((m) => (
                        <div key={m.label} className="rounded-xl border bg-card p-4 sm:p-5">
                            <dt className="text-sm font-medium text-muted-foreground">{m.label}</dt>
                            <dd className="mt-1 text-2xl font-bold">{m.value}</dd>
                            <dd className="mt-1 text-xs text-muted-foreground">{m.note}</dd>
                        </div>
                    ))}
                </dl>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_20rem] gap-6 items-start">
                <section aria-labelledby="dash-recent" className="min-w-0 rounded-xl border bg-card">
                    <div className="flex items-center justify-between gap-2 border-b px-5 py-3">
                        <h2 id="dash-recent" className="font-bold">최근 발행 기사</h2>
                        <Link href="/admin/magazine" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:underline">
                            전체 보기 <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>
                    {stats.recentPosts.length === 0 ? (
                        <p className="px-5 py-10 text-center text-sm text-muted-foreground">발행한 기사가 없습니다.</p>
                    ) : (
                        <ul className="divide-y">
                            {stats.recentPosts.map((post) => (
                                <li key={post.id}>
                                    <Link href={`/admin/magazine/edit/${post.id}`} className="block px-5 py-3 transition-colors hover:bg-muted/50">
                                        <span className="block font-medium line-clamp-1">{post.title}</span>
                                        <span className="mt-0.5 block text-xs text-muted-foreground">
                                            {post.category?.name ?? '미분류'}
                                            {post.publishedAt && ` · ${formatMagazineDate(post.publishedAt)}`}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <div className="space-y-6">
                    <CountList id="dash-tasks" title="처리할 일" items={tasks} highlight />
                    <CountList id="dash-totals" title="등록 현황" items={totals} />
                </div>
            </div>
        </div>
    );
}

/** 이름·건수·이동 링크 목록. highlight면 0건이 아닌 값을 강조한다 */
function CountList({ id, title, items, highlight = false }: {
    id: string;
    title: string;
    items: { label: string; count: number; href: string }[];
    highlight?: boolean;
}) {
    return (
        <section aria-labelledby={id} className="rounded-xl border bg-card">
            <h2 id={id} className="border-b px-5 py-3 font-bold">{title}</h2>
            <ul className="divide-y">
                {items.map((item) => (
                    <li key={item.label}>
                        <Link href={item.href} className="flex items-center justify-between gap-3 px-5 py-3 text-sm transition-colors hover:bg-muted/50">
                            <span>{item.label}</span>
                            <span className="flex items-center gap-1">
                                <span className={highlight && item.count > 0 ? 'font-bold text-rose-600' : 'font-semibold'}>
                                    {item.count.toLocaleString()}건
                                </span>
                                <ChevronRight className="w-4 h-4 text-muted-foreground" />
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}
