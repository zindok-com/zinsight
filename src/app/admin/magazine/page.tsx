import { requireAdminPage } from '@/lib/admin-auth';
import { getPostsWithAnalytics, getDashboardAnalytics, getRecentArticlesLeaderboard } from "@/actions/admin/analytics-actions";
import { prisma } from "@/lib/db";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Users, Eye, TrendingUp, FileText } from "lucide-react";
import Link from "next/link";
import { MagazineListTable } from "@/components/admin/magazine/MagazineListTable";

export const dynamic = 'force-dynamic';

export default async function MagazinePage() {
    await requireAdminPage();
    const [posts, authors, categories, analytics, leaderboard] = await Promise.all([
        getPostsWithAnalytics(),
        prisma.author.findMany({ orderBy: { name: 'asc' } }),
        prisma.magazineCategory.findMany({ orderBy: { id: 'asc' } }),
        getDashboardAnalytics(7),
        getRecentArticlesLeaderboard(30, 50)
    ]);

    const { summary } = analytics;

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">매거진 포스트 관리</h1>
                    <p className="text-muted-foreground">기사를 작성·수정하고 발행 상태를 관리합니다.</p>
                </div>
                <div className="flex items-center gap-2">
                    <Link href="/admin/seo-monitoring?tab=traffic">
                        <Button variant="outline" size="sm" className="text-slate-700">
                            <TrendingUp className="w-4 h-4 mr-1.5 text-indigo-600" /> 유입 채널 분석
                        </Button>
                    </Link>
                    <Link href="/admin/magazine/new">
                        <Button className="bg-indigo-600 hover:bg-indigo-700">
                            <Plus className="w-4 h-4 mr-2" /> 새 포스트 등록
                        </Button>
                    </Link>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-sm font-medium">총 포스트</CardTitle>
                        <FileText className="w-4 h-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{posts.length.toLocaleString()}건</div>
                        <p className="text-xs text-muted-foreground">초안·숨김 {posts.filter((p) => p.status !== 'PUBLISHED').length}건 포함</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-sm font-medium">공개 중</CardTitle>
                        <TrendingUp className="w-4 h-4 text-emerald-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-emerald-700">{posts.filter((p: any) => p.status === 'PUBLISHED').length.toLocaleString()}건</div>
                        <p className="text-xs text-muted-foreground">사이트에 보이는 기사</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-sm font-medium">최근 7일 방문자</CardTitle>
                        <Users className="w-4 h-4 text-blue-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-blue-700">{summary.totalDau.toLocaleString()}명</div>
                        <p className="text-xs text-muted-foreground">일별 방문자 합계 (GA4)</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-sm font-medium">최근 7일 페이지뷰</CardTitle>
                        <Eye className="w-4 h-4 text-indigo-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-indigo-700">{summary.totalViews.toLocaleString()}회</div>
                        <p className="text-xs text-muted-foreground">기사 외 전체 페이지 포함 (GA4)</p>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>포스트 목록</CardTitle>
                    <CardDescription>
                        발행일 최신순입니다. 행을 누르면 내용을 바로 볼 수 있습니다.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {posts.length === 0 ? (
                        <div className="text-center py-10 text-muted-foreground">
                            등록된 포스트가 없습니다. 첫 번째 매거진 포스트를 등록해 보세요.
                        </div>
                    ) : (
                        <MagazineListTable
                            posts={posts as any}
                            authors={authors}
                            categories={categories}
                        />
                    )}
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle>최근 30일 기사 조회 순위</CardTitle>
                    <CardDescription>
                        최근 발행한 기사 50건을 조회수 순으로 보여줍니다. (GA4)
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {leaderboard.length === 0 ? (
                        <div className="text-center py-10 text-muted-foreground">성과 데이터가 없습니다.</div>
                    ) : (
                        <div className="border rounded-md overflow-x-auto">
                            <table className="w-full min-w-[600px] text-sm text-left">
                                <thead className="bg-muted">
                                    <tr>
                                        <th className="whitespace-nowrap px-4 py-3 font-medium">순위</th>
                                        <th className="whitespace-nowrap px-4 py-3 font-medium">기사 제목</th>
                                        <th className="whitespace-nowrap px-4 py-3 font-medium text-right">조회수 (GA4)</th>
                                        <th className="whitespace-nowrap px-4 py-3 font-medium text-right">프로필 전환수</th>
                                        <th className="whitespace-nowrap px-4 py-3 font-medium text-right">전환율</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {leaderboard.map((item, idx) => {
                                        const convRate = item.views > 0 ? ((item.radarClicks / item.views) * 100).toFixed(2) : '0.00';
                                        return (
                                            <tr key={item.id} className="hover:bg-muted/50 transition-colors">
                                                <td className="px-4 py-3 text-muted-foreground font-medium">{idx + 1}</td>
                                                <td className="px-4 py-3 font-medium truncate max-w-[300px]">{item.title}</td>
                                                <td className="px-4 py-3 text-right font-bold text-indigo-600">{item.views.toLocaleString()}</td>
                                                <td className="px-4 py-3 text-right font-medium">{item.radarClicks.toLocaleString()}</td>
                                                <td className="px-4 py-3 text-right text-emerald-600 font-medium">{convRate}%</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
