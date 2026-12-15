import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import {
    getOrgCombinedReport,
    type CombinedChannelRow,
    type CombinedReportPeriod,
} from '@/actions/admin/org-combined-report-actions';
import { PrintButton } from '@/components/share-stats/PrintButton';
import {
    KpiGrid,
    Section,
    ShareBarList,
    ShareBrand,
    ShareFooter,
    EmptyNote,
    formatPercent,
    sourceRows,
    linkRows,
} from '@/components/share-stats/ShareStatsParts';
import type { CustomChannel } from '@/lib/analytics/types';

export const dynamic = 'force-dynamic';
export const metadata = { title: '통합 리포트' };

interface PageProps {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ period?: string }>;
}

// A4 세로. 브라우저 '인쇄 → PDF로 저장'으로 내려받음. 관리자 메뉴·바깥 여백은 인쇄에서 뺌
const PRINT_CSS = `
@page { size: A4 portrait; margin: 12mm; }
@media print {
  html, body { background: #fff !important; }
  #admin-sidebar, [aria-controls="admin-sidebar"] { display: none !important; }
  main { padding: 0 !important; }
  .report-sheet { box-shadow: none !important; border: 0 !important; padding: 0 !important; max-width: none !important; }
  .report-sheet section { padding: 10px 12px; }
  thead { display: table-header-group; }
  tr { break-inside: avoid; }
}
`;

const PERIODS: Array<{ value: string; label: string }> = [
    { value: 'all', label: '누적 전체' },
    { value: '90', label: '최근 90일' },
    { value: '30', label: '최근 30일' },
    { value: '7', label: '최근 7일' },
];

const CHANNEL_NAME: Record<CustomChannel, string> = {
    ai_service: 'AI 서비스',
    search: '검색엔진',
    sns: 'SNS',
    direct: '직접 방문',
    other: '기타',
};

const n = (v: number | null | undefined) => (v == null ? '—' : v.toLocaleString('ko-KR'));

function parsePeriod(p?: string): CombinedReportPeriod {
    if (p === '7') return 7;
    if (p === '30') return 30;
    if (p === '90') return 90;
    return 'all';
}

function channelRows(rows: CombinedChannelRow[]) {
    const total = rows.reduce((s, r) => s + r.sessions, 0);
    return rows.map((r) => ({ key: r.channel, name: CHANNEL_NAME[r.channel] ?? r.label, value: r.sessions, share: total > 0 ? r.sessions / total : 0 }));
}

function Kpis({ items }: { items: Array<{ label: string; value: string; sub?: string; accent?: boolean }> }) {
    return (
        <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-5 print:grid-cols-5">
            {items.map((item) => (
                <div
                    key={item.label}
                    className={`break-inside-avoid rounded-xl border p-3 ${item.accent ? 'border-indigo-200 bg-indigo-50' : 'border-slate-200 bg-white'}`}
                >
                    <dt className={`text-xs font-semibold ${item.accent ? 'text-indigo-700' : 'text-slate-500'}`}>{item.label}</dt>
                    <dd className="mt-1 text-xl font-bold tabular-nums text-slate-900">{item.value}</dd>
                    {item.sub && <dd className="mt-0.5 text-[11px] text-slate-500 tabular-nums">{item.sub}</dd>}
                </div>
            ))}
        </dl>
    );
}

export default async function OrgCombinedReportPage({ params, searchParams }: PageProps) {
    const { id } = await params;
    const { period: periodParam } = await searchParams;
    const period = parsePeriod(periodParam);
    const data = await getOrgCombinedReport(Number(id), period);
    if (!data) notFound();

    const { org, profile, articles, articleTotals, card } = data;
    const generated = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short' }).format(new Date());
    const firstPublished = articles.find((a) => a.publishedAt)?.publishedAt;
    const rangeLabel =
        period === 'all'
            ? `누적 (~ ${data.range.endDate})${firstPublished ? ` · 첫 기사 ${firstPublished}` : ''}`
            : `${data.range.startDate} ~ ${data.range.endDate}`;
    const searchImpressions = (profile.searchImpressions ?? 0) + articleTotals.searchImpressions;
    const searchClicks = (profile.searchClicks ?? 0) + articleTotals.searchClicks;

    return (
        <div className="py-2 print:p-0">
            <style>{PRINT_CSS}</style>

            {/* 도구 막대 (인쇄 시 숨김) */}
            <div className="mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-2 print:hidden">
                <Link
                    href={`/admin/companies/${id}/analytics`}
                    className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:text-slate-900"
                >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    조직 애널리틱스로
                </Link>
                <div className="flex flex-wrap items-center gap-1.5">
                    {PERIODS.map((p) => {
                        const active = String(period) === p.value;
                        return (
                            <Link
                                key={p.value}
                                href={`?period=${p.value}`}
                                aria-current={active ? 'page' : undefined}
                                className={`inline-flex h-11 items-center rounded-full border px-3.5 text-sm font-medium ${
                                    active ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                {p.label}
                            </Link>
                        );
                    })}
                    <PrintButton />
                </div>
            </div>

            <article className="report-sheet mx-auto max-w-[210mm] space-y-3 rounded-xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm sm:p-8">
                <header className="border-b border-slate-200 pb-3">
                    <ShareBrand />
                    <h1 className="mt-2 text-lg font-bold leading-snug sm:text-xl">{org.name} · 진사이트 통합 성과 리포트</h1>
                    <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                        기간 {rangeLabel} · 작성 {generated}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                        기업 프로필과 진사이트 매거진 연결 기사 {articleTotals.count}건{card ? ', 진사이트 카드' : ''}의 방문·검색 성과를 모았습니다.
                    </p>
                </header>

                <Kpis
                    items={[
                        { label: '기업 프로필 조회', value: n(profile.views) },
                        { label: '연결 기사', value: `${n(articleTotals.count)}건` },
                        { label: '기사 조회 합계', value: n(articleTotals.views) },
                        { label: '구글 검색 노출', value: n(searchImpressions), sub: `검색 클릭 ${n(searchClicks)}회` },
                        {
                            label: '기사 → 프로필 이동',
                            value: n(articleTotals.profileClicks),
                            sub: `기사 조회 대비 ${formatPercent(articleTotals.views > 0 ? articleTotals.profileClicks / articleTotals.views : null)}`,
                            accent: true,
                        },
                    ]}
                />

                <Section title="기사별 성과" note="발행 순. 검색 노출·클릭은 구글 검색 결과에 기사가 보인 횟수와 눌린 횟수입니다.">
                    {articles.length === 0 ? (
                        <EmptyNote />
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[560px] text-xs">
                                <thead>
                                    <tr className="border-b border-slate-200 text-left text-slate-500">
                                        <th className="py-1.5 pr-2 font-semibold">발행일</th>
                                        <th className="py-1.5 pr-2 font-semibold">기사</th>
                                        <th className="py-1.5 pl-2 text-right font-semibold">조회</th>
                                        <th className="py-1.5 pl-2 text-right font-semibold">검색 노출</th>
                                        <th className="py-1.5 pl-2 text-right font-semibold">검색 클릭</th>
                                        <th className="py-1.5 pl-2 text-right font-semibold">프로필 이동</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {articles.map((a) => (
                                        <tr key={a.id} className="border-b border-slate-100 align-top">
                                            <td className="whitespace-nowrap py-1.5 pr-2 tabular-nums text-slate-500">{a.publishedAt ?? '—'}</td>
                                            <td className="py-1.5 pr-2">
                                                <a href={a.url} target="_blank" rel="noreferrer" className="font-medium text-slate-800 hover:underline break-keep">
                                                    {a.title}
                                                </a>
                                            </td>
                                            <td className="py-1.5 pl-2 text-right tabular-nums">{n(a.views)}</td>
                                            <td className="py-1.5 pl-2 text-right tabular-nums">{n(a.searchImpressions)}</td>
                                            <td className="py-1.5 pl-2 text-right tabular-nums">{n(a.searchClicks)}</td>
                                            <td className="py-1.5 pl-2 text-right tabular-nums font-semibold text-indigo-700">{n(a.profileClicks)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr className="border-t-2 border-slate-300 font-bold">
                                        <td className="py-1.5 pr-2" colSpan={2}>합계</td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums">{n(articleTotals.views)}</td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums">{n(articleTotals.searchImpressions)}</td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums">{n(articleTotals.searchClicks)}</td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums text-indigo-700">{n(articleTotals.profileClicks)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    )}
                </Section>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 print:grid-cols-2">
                    <Section title="기사 유입 경로" note="연결 기사 전체의 방문(세션) 합계">
                        <ShareBarList rows={channelRows(data.articleChannels)} unit="회" />
                    </Section>
                    <Section title="기업 프로필 유입 경로" note="프로필 페이지 방문(세션)">
                        <ShareBarList rows={channelRows(profile.channels)} unit="회" />
                    </Section>
                </div>

                <Section title="기업 프로필" note={org.pageUrl.replace('https://', '')}>
                    <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4 print:grid-cols-4">
                        {[
                            ['조회', n(profile.views)],
                            ['구글 검색 노출', n(profile.searchImpressions)],
                            ['외부 링크 클릭', n(profile.outboundClicks)],
                            ['프로필 → 기사 이동', n(profile.articleClicks)],
                        ].map(([label, value]) => (
                            <div key={label} className="rounded-lg bg-slate-50 px-3 py-2">
                                <dt className="text-[11px] text-slate-500">{label}</dt>
                                <dd className="font-bold tabular-nums">{value}</dd>
                            </div>
                        ))}
                    </dl>
                    {profile.searchQueries.length > 0 && (
                        <div className="mt-3">
                            <h3 className="text-xs font-semibold text-slate-600">프로필이 노출된 구글 검색어 (상위 {profile.searchQueries.length}개)</h3>
                            <ul className="mt-1 grid grid-cols-1 gap-x-4 text-xs sm:grid-cols-2 print:grid-cols-2">
                                {profile.searchQueries.map((q) => (
                                    <li key={q.query} className="flex justify-between gap-2 border-b border-slate-100 py-1">
                                        <span className="truncate">{q.query}</span>
                                        <span className="shrink-0 tabular-nums text-slate-500">노출 {n(q.impressions)} · 클릭 {n(q.clicks)}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                    {profile.outboundLinks.length > 0 && (
                        <div className="mt-3">
                            <h3 className="text-xs font-semibold text-slate-600">프로필에서 나간 링크</h3>
                            <ul className="mt-1 text-xs">
                                {profile.outboundLinks.map((l) => (
                                    <li key={l.url} className="flex justify-between gap-2 border-b border-slate-100 py-1">
                                        <span className="truncate">{l.domain || l.url}</span>
                                        <span className="shrink-0 tabular-nums text-slate-500">{n(l.clicks)}회</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </Section>

                {card && (
                    <Section title="진사이트 카드 (링크 페이지)" note={`${card.range.from} ~ ${card.range.to} · 진사이트 자체 서버 집계`}>
                        <KpiGrid stats={card} variant="report" />
                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 print:grid-cols-2">
                            <div>
                                <h3 className="mb-2 text-xs font-semibold text-slate-600">상위 링크 (클릭 순)</h3>
                                <ShareBarList rows={linkRows(card)} unit="회" limit={5} />
                            </div>
                            <div>
                                <h3 className="mb-2 text-xs font-semibold text-slate-600">유입 경로 (방문 순)</h3>
                                <ShareBarList rows={sourceRows(card)} unit="회" limit={5} />
                            </div>
                        </div>
                    </Section>
                )}

                <p className="text-[10px] leading-relaxed text-slate-500">
                    집계 기준: 조회·유입 경로·링크 이동은 Google Analytics 4, 검색 노출·클릭·검색어는 Google Search Console(최근 2일 제외,{' '}
                    {data.gscRange.endDate}까지) 기준입니다. 기사 → 프로필 이동은 기사 본문에서 기업 프로필 링크를 누른 횟수입니다. AI 서비스 답변 안에서 읽힌
                    횟수처럼 외부에서 측정할 수 없는 노출은 포함하지 않습니다. 개인을 알 수 있는 정보는 포함하지 않습니다.
                </p>
                <ShareFooter />
            </article>
        </div>
    );
}
