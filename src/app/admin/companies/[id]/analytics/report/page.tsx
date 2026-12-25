import { requireAdminPage } from '@/lib/admin-auth';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import {
    getOrgCombinedReport,
    type CombinedChannelRow,
    type CombinedNamedRow,
    type CombinedQueryRow,
    type CombinedReportPeriod,
    type CombinedTrendPoint,
} from '@/actions/admin/org-combined-report-actions';
import { PrintButton } from '@/components/share-stats/PrintButton';
import {
    Section,
    ShareBrand,
    ShareFooter,
    EmptyNote,
    formatPercent,
    linkRows,
} from '@/components/share-stats/ShareStatsParts';
import type { CustomChannel } from '@/lib/analytics/types';
import { cityName, platformName } from '@/lib/analytics/display-names';

export const dynamic = 'force-dynamic';
export const metadata = { title: '통합 리포트' };

interface PageProps {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ period?: string }>;
}

// A4 세로 2쪽 (1쪽 성과 요약, 2쪽 상세 분석). 브라우저 '인쇄 → PDF로 저장'으로 내려받음.
// 관리자 메뉴·바깥 여백은 인쇄에서 뺌. 기사가 아주 많으면 1쪽 표가 넘쳐 3쪽이 될 수 있음
const PRINT_CSS = `
@page { size: A4 portrait; margin: 12mm; }
.report-page-2 section > div:last-child { margin-top: 0.5rem; }
@media print {
  html, body { background: #fff !important; }
  #admin-sidebar, [aria-controls="admin-sidebar"] { display: none !important; }
  main { padding: 0 !important; }
  .report-sheet { box-shadow: none !important; border: 0 !important; padding: 0 !important; max-width: none !important; }
  .report-sheet section { padding: 8px 12px; }
  .report-page-2 { break-before: page; border-top: 0 !important; padding-top: 0 !important; margin-top: 0 !important; }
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

const DEVICE_NAME: Record<string, string> = { desktop: 'PC', mobile: '모바일', tablet: '태블릿', smart_tv: 'TV' };
const VISITOR_TYPE_NAME: Record<string, string> = { new: '처음 방문', returning: '다시 방문' };
const QUERY_SOURCE_NAME: Record<CombinedQueryRow['source'], string> = { profile: '프로필', articles: '기사', both: '둘 다' };

const n = (v: number | null | undefined) => (v == null ? '—' : v.toLocaleString('ko-KR'));
/** 클릭률 (노출이 없으면 —) */
const ctr = (clicks: number | null | undefined, impressions: number | null | undefined) =>
    impressions ? formatPercent((clicks ?? 0) / impressions) : '—';
/** 구글 검색 평균 순위 */
const rank = (v: number | null | undefined) => (v == null ? '—' : `${v.toFixed(1)}위`);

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

const namedRows = (rows: CombinedNamedRow[], rename: (name: string) => string = (s) => s) =>
    rows.map((r) => ({ key: r.key, name: rename(r.name), value: r.sessions, share: r.share }));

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

/** 프로필·기사 조회 누적 막대 (일 또는 월) */
function TrendBars({ points, monthly }: { points: CombinedTrendPoint[]; monthly: boolean }) {
    const totals = points.map((p) => p.profile + p.articles);
    if (totals.every((t) => t === 0)) return <EmptyNote />;
    const max = Math.max(1, ...totals);
    const label = (key: string) =>
        monthly ? `${key.slice(2, 4)}.${Number(key.slice(5, 7))}` : `${Number(key.slice(5, 7))}.${Number(key.slice(8, 10))}`;
    const ticks = new Set([0, Math.floor((points.length - 1) / 2), points.length - 1]);
    return (
        <div>
            <div className="flex items-center justify-between text-[10px] text-slate-500 tabular-nums">
                <span className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-sm bg-indigo-500 print-exact" aria-hidden="true" />
                        기업 프로필
                    </span>
                    <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-sm bg-sky-300 print-exact" aria-hidden="true" />
                        연결 기사
                    </span>
                </span>
                <span>
                    {monthly ? '월' : '일'} 최대 {n(max)}회
                </span>
            </div>
            <div
                className="mt-1 flex h-[96px] items-end gap-px border-b border-slate-200"
                role="img"
                aria-label={`${monthly ? '월별' : '일자별'} 조회: ${points.map((p) => `${p.key} 프로필 ${p.profile} 기사 ${p.articles}`).join(', ')}`}
            >
                {points.map((p) => (
                    <div key={p.key} className="flex h-full min-w-0 flex-1 flex-col justify-end" title={`${p.key} 프로필 ${p.profile} · 기사 ${p.articles}`}>
                        <div className="w-full rounded-t-sm bg-sky-300 print-exact" style={{ height: `${(p.articles / max) * 100}%` }} />
                        <div className="w-full bg-indigo-500 print-exact" style={{ height: `${(p.profile / max) * 100}%` }} />
                    </div>
                ))}
            </div>
            <div className="relative mt-1 h-4 text-[10px] text-slate-500 tabular-nums">
                {points.map((p, i) =>
                    ticks.has(i) ? (
                        <span
                            key={p.key}
                            className="absolute"
                            style={
                                i === 0
                                    ? { left: 0 }
                                    : i === points.length - 1
                                      ? { right: 0 }
                                      : { left: `${((i + 0.5) / points.length) * 100}%`, transform: 'translateX(-50%)' }
                            }
                        >
                            {label(p.key)}
                        </span>
                    ) : null
                )}
            </div>
        </div>
    );
}

/** 2쪽용 촘촘한 막대 목록: 한 줄에 이름 · 막대 · 숫자 · 비율 */
function CompactBars({ rows, unit = '회', limit }: { rows: Array<{ key: string; name: string; sub?: string; value: number; share: number }>; unit?: string; limit?: number }) {
    if (rows.length === 0) return <EmptyNote />;
    const shown = limit ? rows.slice(0, limit) : rows;
    return (
        <ol className="space-y-1">
            {shown.map((r) => (
                <li key={r.key} className="grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-2 text-xs">
                    <span className="truncate text-slate-800" title={r.sub ? `${r.name} (${r.sub})` : r.name}>
                        {r.name}
                    </span>
                    <span className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <span className="block h-full rounded-full bg-indigo-400 print-exact" style={{ width: `${Math.max(r.share * 100, r.value > 0 ? 1 : 0)}%` }} />
                    </span>
                    <span className="whitespace-nowrap text-right tabular-nums">
                        <span className="font-semibold">{n(r.value)}</span>
                        <span className="text-[10px] text-slate-500">{unit}</span>
                        <span className="ml-1 inline-block w-11 text-right text-[11px] text-slate-500">{formatPercent(r.share)}</span>
                    </span>
                </li>
            ))}
        </ol>
    );
}

/** 이름-값 두 줄 목록 (2쪽 프로필·카드 요약) */
function MiniStats({ items }: { items: Array<[string, string]> }) {
    return (
        <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
            {items.map(([label, value]) => (
                <div key={label} className="flex items-baseline justify-between gap-2 border-b border-slate-100 py-0.5">
                    <dt className="text-slate-500">{label}</dt>
                    <dd className="font-bold tabular-nums">{value}</dd>
                </div>
            ))}
        </dl>
    );
}

/** 비율 한 줄 막대 (기기·처음/다시 방문) */
function SplitBar({ rows, rename }: { rows: CombinedNamedRow[]; rename: Record<string, string> }) {
    if (rows.length === 0) return <EmptyNote />;
    const colors = ['bg-indigo-500', 'bg-sky-300', 'bg-amber-300', 'bg-slate-300'];
    return (
        <div>
            <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
                {rows.map((r, i) => (
                    <div key={r.key} className={`${colors[i % colors.length]} print-exact`} style={{ width: `${r.share * 100}%` }} />
                ))}
            </div>
            <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
                {rows.map((r, i) => (
                    <li key={r.key} className="inline-flex items-center gap-1">
                        <span className={`h-2 w-2 rounded-sm ${colors[i % colors.length]} print-exact`} aria-hidden="true" />
                        <span className="text-slate-700">{rename[r.name] ?? r.name}</span>
                        <span className="tabular-nums font-semibold">{formatPercent(r.share)}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default async function OrgCombinedReportPage({ params, searchParams }: PageProps) {
    await requireAdminPage();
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
    const notes = data.searchNotes;
    // 노출 가중 평균 순위 (Search Console과 같은 방식)
    const weightedPosition = (rows: Array<{ searchImpressions: number | null; searchPosition: number | null }>) => {
        let imp = 0;
        let acc = 0;
        for (const r of rows) {
            if (!r.searchImpressions || r.searchPosition == null) continue;
            imp += r.searchImpressions;
            acc += r.searchImpressions * r.searchPosition;
        }
        return imp > 0 ? acc / imp : null;
    };
    const articlePosition = weightedPosition(articles);
    const totalPosition = weightedPosition([...articles, profile]);
    const imageTotal = notes.imageImpressions.profile + notes.imageImpressions.articles;
    const coverageRate = notes.queryCoverage.total > 0 ? notes.queryCoverage.withQuery / notes.queryCoverage.total : null;
    const googleArticleVisits = notes.googleVisits.articles;
    const googleVisitsTotal = googleArticleVisits + notes.googleVisits.profile;

    // 1쪽 '한눈에 보기' 문장 (데이터가 있는 것만)
    const highlights: string[] = [];
    const topArticle = [...articles].sort((a, b) => b.views - a.views)[0];
    if (topArticle && topArticle.views > 0) {
        highlights.push(`가장 많이 읽힌 기사는 「${topArticle.title}」입니다 (조회 ${n(topArticle.views)}회).`);
    }
    const channelTotal = data.totalChannels.reduce((s, c) => s + c.sessions, 0);
    const topChannel = data.totalChannels[0];
    if (topChannel && channelTotal > 0) {
        highlights.push(
            `프로필과 기사 방문의 유입 경로 1위는 ${CHANNEL_NAME[topChannel.channel] ?? topChannel.label}입니다 (${formatPercent(topChannel.sessions / channelTotal)}).`
        );
    }
    const aiChannel = data.totalChannels.find((c) => c.channel === 'ai_service');
    if (aiChannel && aiChannel.sessions > 0) {
        highlights.push(`ChatGPT·Perplexity 같은 AI 서비스 답변에서 넘어온 방문이 ${n(aiChannel.sessions)}회 있었습니다.`);
    }
    const topQuery = data.searchQueries[0];
    if (topQuery && topQuery.impressions > 0) {
        highlights.push(`구글 검색에서 가장 많이 노출된 검색어는 ‘${topQuery.query}’입니다 (노출 ${n(topQuery.impressions)}회).`);
    }
    if (articleTotals.profileClicks > 0) {
        highlights.push(`기사를 읽은 뒤 기업 프로필로 이동한 횟수는 ${n(articleTotals.profileClicks)}회입니다.`);
    }
    if (card) {
        highlights.push(`진사이트 카드는 ${n(card.views)}회 방문됐고, 카드 안 링크가 ${n(card.clicks)}회 눌렸습니다.`);
    }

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

            <article className="report-sheet mx-auto max-w-[210mm] rounded-xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm sm:p-8">
                {/* ── 1쪽: 성과 요약 ── */}
                <div className="space-y-3">
                    <header className="border-b border-slate-200 pb-3">
                        <ShareBrand />
                        <h1 className="mt-2 text-lg font-bold leading-snug sm:text-xl">{org.name} · 진사이트 통합 성과 리포트</h1>
                        <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                            기간 {rangeLabel} · 작성 {generated}
                        </p>
                        <p className="mt-1 text-xs text-slate-600">
                            기업 프로필과 진사이트 매거진 연결 기사 {articleTotals.count}건{card ? ', 진사이트 카드' : ''}의 방문·검색 성과를 모았습니다. 1쪽은 요약,
                            2쪽은 유입·검색어·방문자 상세입니다.
                        </p>
                    </header>

                    <Kpis
                        items={[
                            { label: '기업 프로필 조회', value: n(profile.views) },
                            { label: '연결 기사', value: `${n(articleTotals.count)}건` },
                            { label: '기사 조회 합계', value: n(articleTotals.views) },
                            {
                                label: '구글 검색 노출',
                                value: n(searchImpressions),
                                sub: `프로필 ${n(profile.searchImpressions)} · 기사 ${n(articleTotals.searchImpressions)} · 클릭 ${n(searchClicks)}`,
                            },
                            {
                                label: '기사 → 프로필 이동',
                                value: n(articleTotals.profileClicks),
                                sub: `기사 조회 대비 ${formatPercent(articleTotals.views > 0 ? articleTotals.profileClicks / articleTotals.views : null)}`,
                                accent: true,
                            },
                        ]}
                    />

                    {highlights.length > 0 && (
                        <Section title="한눈에 보기">
                            <ul className="list-disc space-y-1 pl-4 text-sm leading-relaxed text-slate-700 marker:text-indigo-400">
                                {highlights.map((h) => (
                                    <li key={h}>{h}</li>
                                ))}
                            </ul>
                        </Section>
                    )}

                    <Section
                        title={data.trendMonthly ? '월별 조회 추이' : '일자별 조회 추이'}
                        note="기업 프로필과 연결 기사의 페이지 조회 수 (Google Analytics 4)"
                    >
                        <TrendBars points={data.trend} monthly={data.trendMonthly} />
                    </Section>

                    <Section
                        title="페이지별 성과"
                        note="조회는 모든 경로로 페이지를 연 횟수(GA4), 검색 노출·클릭·순위는 구글 웹 검색 결과 기준(Search Console)입니다. 기사는 발행 순."
                    >
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[600px] text-xs">
                                <thead>
                                    <tr className="border-b border-slate-200 text-left text-slate-500">
                                        <th className="py-1.5 pr-2 font-semibold">발행일</th>
                                        <th className="py-1.5 pr-2 font-semibold">페이지</th>
                                        <th className="py-1.5 pl-2 text-right font-semibold">조회</th>
                                        <th className="py-1.5 pl-2 text-right font-semibold">검색 노출</th>
                                        <th className="py-1.5 pl-2 text-right font-semibold">검색 클릭</th>
                                        <th className="py-1.5 pl-2 text-right font-semibold">클릭률</th>
                                        <th className="py-1.5 pl-2 text-right font-semibold">평균 순위</th>
                                        <th className="py-1.5 pl-2 text-right font-semibold">프로필 이동</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr className="border-b border-slate-200 bg-slate-50 align-top">
                                        <td className="py-1.5 pr-2 text-slate-400">—</td>
                                        <td className="py-1.5 pr-2 font-semibold text-slate-800">기업 프로필</td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums">{n(profile.views)}</td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums">{n(profile.searchImpressions)}</td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums">{n(profile.searchClicks)}</td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums">{ctr(profile.searchClicks, profile.searchImpressions)}</td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums">{rank(profile.searchPosition)}</td>
                                        <td className="py-1.5 pl-2 text-right text-slate-400">—</td>
                                    </tr>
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
                                            <td className="py-1.5 pl-2 text-right tabular-nums">{ctr(a.searchClicks, a.searchImpressions)}</td>
                                            <td className="py-1.5 pl-2 text-right tabular-nums">{rank(a.searchPosition)}</td>
                                            <td className="py-1.5 pl-2 text-right tabular-nums font-semibold text-indigo-700">{n(a.profileClicks)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr className="border-t-2 border-slate-300 font-semibold">
                                        <td className="py-1.5 pr-2" colSpan={2}>
                                            기사 합계 ({n(articleTotals.count)}건)
                                        </td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums">{n(articleTotals.views)}</td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums">{n(articleTotals.searchImpressions)}</td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums">{n(articleTotals.searchClicks)}</td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums">{ctr(articleTotals.searchClicks, articleTotals.searchImpressions)}</td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums">{rank(articlePosition)}</td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums text-indigo-700">{n(articleTotals.profileClicks)}</td>
                                    </tr>
                                    <tr className="font-bold">
                                        <td className="py-1.5 pr-2" colSpan={2}>
                                            전체 (프로필 + 기사)
                                        </td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums">{n((profile.views ?? 0) + articleTotals.views)}</td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums">{n(searchImpressions)}</td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums">{n(searchClicks)}</td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums">{ctr(searchClicks, searchImpressions)}</td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums">{rank(totalPosition)}</td>
                                        <td className="py-1.5 pl-2 text-right tabular-nums text-indigo-700">{n(articleTotals.profileClicks)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </Section>
                </div>

                {/* ── 2쪽: 상세 분석 ── */}
                <div className="report-page-2 mt-8 space-y-2.5 border-t-2 border-dashed border-slate-200 pt-6">
                    <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-2">
                        <div className="flex items-center gap-2">
                            <ShareBrand compact />
                            <h2 className="text-sm font-bold">{org.name} · 상세 분석</h2>
                        </div>
                        <p className="text-[11px] text-slate-500 tabular-nums">기간 {rangeLabel}</p>
                    </header>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 print:grid-cols-2">
                        <Section title="기사 유입 경로" note="연결 기사 전체의 방문(세션)">
                            <CompactBars rows={channelRows(data.articleChannels)} />
                        </Section>
                        <Section title="기업 프로필 유입 경로" note="프로필 페이지 방문(세션)">
                            <CompactBars rows={channelRows(profile.channels)} />
                        </Section>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 print:grid-cols-2">
                        <Section title="들어온 곳 상위" note="네이버·구글·ChatGPT 등 실제 출처별 방문 (프로필+기사)">
                            <CompactBars rows={namedRows(data.platforms, platformName)} limit={5} />
                        </Section>
                        <Section
                            title="구글 검색어 상위"
                            note={
                                coverageRate != null && notes.queryCoverage.withQuery > 0
                                    ? `노출 많은 순. 검색어가 공개된 노출 ${n(notes.queryCoverage.withQuery)}/${n(notes.queryCoverage.total)}회 (${formatPercent(coverageRate)})`
                                    : '노출 많은 순 (Search Console)'
                            }
                        >
                            {data.searchQueries.length === 0 ? (
                                <p className="py-3 text-xs leading-relaxed text-slate-500">
                                    {notes.queryCoverage.total > 0
                                        ? `구글 검색 노출 ${n(notes.queryCoverage.total)}회가 있었지만, 구글은 검색한 사람이 적은 검색어를 개인정보 보호를 위해 공개하지 않아 확인되는 검색어가 없습니다.`
                                        : '이 기간에 구글 검색 노출이 없습니다.'}
                                </p>
                            ) : (
                                <table className="w-full text-xs">
                                    <thead>
                                        <tr className="border-b border-slate-200 text-left text-slate-500">
                                            <th className="py-0.5 pr-2 font-semibold">검색어</th>
                                            <th className="py-1 pl-1 text-right font-semibold">노출</th>
                                            <th className="py-1 pl-1 text-right font-semibold">클릭</th>
                                            <th className="py-1 pl-1 text-right font-semibold">페이지</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {data.searchQueries.slice(0, 6).map((q) => (
                                            <tr key={q.query} className="border-b border-slate-100 leading-tight">
                                                <td className="max-w-0 truncate py-0.5 pr-2 w-full" title={q.query}>
                                                    {q.query}
                                                </td>
                                                <td className="py-0.5 pl-1 text-right tabular-nums">{n(q.impressions)}</td>
                                                <td className="py-0.5 pl-1 text-right tabular-nums">{n(q.clicks)}</td>
                                                <td className="whitespace-nowrap py-0.5 pl-1 text-right text-slate-500">{QUERY_SOURCE_NAME[q.source]}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </Section>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 print:grid-cols-2">
                        <Section title="방문 지역 상위" note="방문(세션) 기준, 프로필+기사. 위치는 접속 IP로 추정">
                            <CompactBars rows={namedRows(data.cities, cityName)} limit={5} />
                        </Section>
                        <Section title="방문 기기 · 재방문" note="방문(세션) 비율, 프로필+기사">
                            <div className="space-y-3">
                                <div>
                                    <h3 className="mb-1.5 text-xs font-semibold text-slate-600">기기</h3>
                                    <SplitBar rows={data.devices} rename={DEVICE_NAME} />
                                </div>
                                <div>
                                    <h3 className="mb-1.5 text-xs font-semibold text-slate-600">처음 방문 / 다시 방문</h3>
                                    <SplitBar rows={data.newVsReturning} rename={VISITOR_TYPE_NAME} />
                                </div>
                            </div>
                        </Section>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 print:grid-cols-2">
                        <Section title="기업 프로필" note={org.pageUrl.replace('https://', '')}>
                            <MiniStats
                                items={[
                                    ['조회', n(profile.views)],
                                    ['외부 링크 클릭', n(profile.outboundClicks)],
                                    ['구글 검색 노출 · 클릭', `${n(profile.searchImpressions)} · ${n(profile.searchClicks)}`],
                                    ['프로필 → 기사 이동', n(profile.articleClicks)],
                                ]}
                            />
                            <h3 className="mb-1 mt-2 text-xs font-semibold text-slate-600">프로필에서 나간 링크 (클릭 순)</h3>
                            <CompactBars
                                rows={(() => {
                                    const total = profile.outboundLinks.reduce((s2, l) => s2 + l.clicks, 0);
                                    return profile.outboundLinks.map((l) => ({
                                        key: l.url,
                                        name: l.domain || l.url,
                                        value: l.clicks,
                                        share: total > 0 ? l.clicks / total : 0,
                                    }));
                                })()}
                                limit={3}
                            />
                        </Section>
                        {card ? (
                            <Section title="진사이트 카드 (링크 페이지)" note={`${card.range.from} ~ ${card.range.to} · 진사이트 자체 서버 집계`}>
                                <MiniStats
                                    items={[
                                        ['방문', `${n(card.views)} (순방문 ${n(card.uniqueViews)}명)`],
                                        ['링크 클릭', n(card.clicks)],
                                        ['외부 이동 비율', formatPercent(card.outboundRate)],
                                        ['문의하기 클릭 · 영상 시청', `${n(card.inquiryClicks)} · ${n(card.videoPlays)}`],
                                    ]}
                                />
                                <h3 className="mb-1 mt-2 text-xs font-semibold text-slate-600">상위 링크 (클릭 순)</h3>
                                <CompactBars rows={linkRows(card)} limit={3} />
                            </Section>
                        ) : (
                            <Section title="진사이트 카드 (링크 페이지)">
                                <p className="py-4 text-center text-xs text-slate-400">이 기간에 집계된 카드 방문이 없습니다.</p>
                            </Section>
                        )}
                    </div>

                    <section className="rounded-lg bg-slate-50 px-3 py-2 text-[10px] leading-relaxed text-slate-600">
                        <h3 className="mb-0.5 text-[11px] font-bold text-slate-700">수치 읽는 법 · 조회와 검색 노출이 다른 이유</h3>
                        <ul className="list-disc space-y-0.5 pl-3.5">
                            <li>
                                <b>검색 노출</b>은 구글 검색 결과에 보인 횟수(누르지 않아도 1회), <b>조회</b>는 네이버·직접 방문·SNS 등 모든 경로로 페이지를 연
                                횟수라 서로 다릅니다. 기사 조회 {n(articleTotals.views)}회 중 구글을 거쳐 온 방문은 {n(googleArticleVisits)}회입니다.
                            </li>
                            {searchClicks !== googleVisitsTotal && (
                                <li>
                                    검색 클릭(Search Console {n(searchClicks)}회)과 구글 유입 방문(GA4 {n(googleVisitsTotal)}회)은 집계 도구가 달라 다릅니다
                                    (이미지·디스커버 유입, 분석 쿠키 거부 등).
                                </li>
                            )}
                            <li>
                                {imageTotal > 0 &&
                                    `구글 이미지 검색 노출 ${n(imageTotal)}회(프로필 ${n(notes.imageImpressions.profile)}·기사 ${n(notes.imageImpressions.articles)})는 웹 검색 노출에 넣지 않았습니다. `}
                                검색 수치는 구글 집계가 늦어 {data.gscRange.endDate}까지
                                {period === 'all' ? '(구글은 최근 16개월만 보관)' : ''}, 조회는 {data.range.endDate}까지입니다.
                            </li>
                            <li>
                                프로필은 프로필 주소(옛 /insight-radar 포함), 기사는 각 기사 주소만 세어 겹치지 않습니다. 조회·유입·지역·기기·링크 이동은 Google
                                Analytics 4, 검색 수치는 Google Search Console 기준이며, AI 답변 안에서 읽힌 횟수는 측정할 수 없어 빠집니다. 개인 정보는
                                포함하지 않습니다.
                            </li>
                        </ul>
                    </section>
                    <ShareFooter />
                </div>
            </article>
        </div>
    );
}
