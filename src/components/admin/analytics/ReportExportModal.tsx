'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { saveAnalyticsReport } from '@/actions/admin/analytics-actions';

interface Props {
    entityType: 'article' | 'organization';
    entityId: number;
    entityName: string;
    currentPeriod: string;
    analyticsData: object;
    onClose: () => void;
}

export function ReportExportModal({
    entityType,
    entityId,
    entityName,
    currentPeriod,
    analyticsData,
    onClose,
}: Props) {
    const [reportType, setReportType] = useState<'simple' | 'detailed'>('simple');
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

    const periodDaysMap: Record<string, number> = { '7': 7, '30': 30, '90': 90, 'all': 0 };
    const periodLabel: Record<string, string> = { '7': '최근 7일', '30': '최근 30일', '90': '최근 90일', 'all': '전체 기간' };
    const periodDays = periodDaysMap[currentPeriod] ?? 30;
    const today = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });

    // 스냅샷을 저장한 뒤 리포트 화면(인쇄용 정리된 문서)으로 이동. 인쇄·PDF 저장은 그 화면에서 한다
    // (예전에는 애널리틱스 화면 자체를 인쇄하려다 인쇄 대상이 없어 빈 쪽이 나왔다)
    const handleCreate = async () => {
        setIsSaving(true);
        setError(null);
        try {
            const report = await saveAnalyticsReport({
                entityType,
                entityId,
                entityName,
                reportType,
                periodDays,
                dataSnapshot: analyticsData,
            });
            router.push(`/admin/analytics/reports/${report.id}`);
        } catch (e) {
            console.error('[ReportExportModal] 스냅샷 저장 실패:', e);
            setError('리포트를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.');
            setIsSaving(false);
        }
    };

    return (
            <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-5">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-bold">📄 리포트 생성</h2>
                        <button onClick={onClose} className="text-muted-foreground hover:text-foreground">✕</button>
                    </div>

                    <div className="space-y-1 text-sm">
                        <p className="text-muted-foreground">대상</p>
                        <p className="font-medium">{entityName}</p>
                    </div>

                    <div className="space-y-2">
                        <p className="text-sm text-muted-foreground">리포트 형식</p>
                        <div className="flex gap-2">
                            {(['simple', 'detailed'] as const).map((t) => (
                                <button
                                    key={t}
                                    onClick={() => setReportType(t)}
                                    className={`flex-1 py-2 rounded-xl border text-sm font-medium transition-colors ${
                                        reportType === t
                                            ? 'bg-foreground text-background border-foreground'
                                            : 'text-muted-foreground border-border hover:text-foreground'
                                    }`}
                                >
                                    {t === 'simple' ? '간편형' : '상세형'}
                                </button>
                            ))}
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                            간편형: 핵심 수치·검색 성과·유입 채널 / 상세형: 세부 플랫폼·검색어·링크 클릭·지역·기기까지
                        </p>
                    </div>

                    <div className="rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground space-y-0.5">
                        <p>📅 기간: {periodLabel[currentPeriod] ?? currentPeriod}</p>
                        <p>🕒 기준일: {today}</p>
                        <p>✅ 지금 화면의 수치가 스냅샷으로 저장되고, 리포트 화면에서 인쇄·PDF 저장을 할 수 있습니다.</p>
                        <p>📂 다시 보기: 관제 · 애널리틱스 &gt; 애널리틱스 리포트</p>
                    </div>

                    {error && <p className="text-xs text-red-600">{error}</p>}

                    <div className="flex gap-3">
                        <button
                            onClick={onClose}
                            className="flex-1 py-2.5 rounded-xl border text-sm font-medium text-muted-foreground hover:text-foreground"
                        >
                            취소
                        </button>
                        <button
                            onClick={handleCreate}
                            disabled={isSaving}
                            className="flex-1 py-2.5 rounded-xl bg-foreground text-background text-sm font-medium hover:opacity-90 disabled:opacity-50"
                        >
                            {isSaving ? '저장 중…' : '리포트 만들기'}
                        </button>
                    </div>
                </div>
            </div>
    );
}