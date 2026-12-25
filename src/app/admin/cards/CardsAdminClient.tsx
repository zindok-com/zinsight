'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { setOrganizationCardEnabled } from '@/actions/admin/org-card-actions';
import { SectionTabs, useSection } from '../companies/[id]/SectionTabs';
import { QrLinksPanel } from './QrLinksPanel';

export interface CardRow {
    id: number;
    name: string;
    /** 공개 카드면 실제 카드로, 비공개면 미리보기로 이어지는 주소 */
    path: string;
    enabled: boolean;
    theme: string;
    /** 이 회사 카드로 연결된 사용 중 QR 코드 */
    qrCodes: string[];
    views: number;
}

type SectionKey = 'cards' | 'qr';

export function CardsAdminClient({ cards: initial, initialSection }: { cards: CardRow[]; initialSection?: string }) {
    const confirm = useConfirm();
    const [cards, setCards] = useState(initial);
    const [query, setQuery] = useState('');
    const [openOnly, setOpenOnly] = useState(false);
    const [savingId, setSavingId] = useState<number | null>(null);
    const [section, setSection] = useSection<SectionKey>(
        [
            { key: 'cards', label: '카드 공개' },
            { key: 'qr', label: 'QR 연결' },
        ],
        initialSection
    );
    const enabledCount = cards.filter((c) => c.enabled).length;
    const keyword = query.trim().toLowerCase();
    const shown = cards.filter((c) => (!openOnly || c.enabled) && (!keyword || c.name.toLowerCase().includes(keyword)));

    const toggle = async (card: CardRow) => {
        const enabled = !card.enabled;
        if (!enabled) {
            const qr = card.qrCodes.length > 0 ? ` 연결된 QR ${card.qrCodes.length}개도 프로필로 이동합니다.` : '';
            if (!(await confirm(`"${card.name}" 카드를 비공개로 바꾸면 카드 주소가 기업 프로필로 이동합니다.${qr} 계속할까요?`))) return;
        }
        setSavingId(card.id);
        try {
            const res = await setOrganizationCardEnabled(card.id, enabled);
            if (!res.success) {
                toast.error(res.error);
                return;
            }
            setCards((prev) => prev.map((c) => (c.id === card.id ? { ...c, enabled } : c)));
            toast.success(`${card.name} 카드를 ${enabled ? '공개했습니다' : '비공개로 바꿨습니다'}.`);
        } catch {
            toast.error('카드 공개 상태를 바꾸지 못했습니다.');
        } finally {
            setSavingId(null);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">진사이트 카드 관리</h1>
                <p className="mt-1 text-muted-foreground">카드를 공개할 회사를 고르고, 명함·SNS에 쓰는 QR 연결을 관리합니다.</p>
            </div>

            <SectionTabs
                items={[
                    { key: 'cards', label: '카드 공개', count: enabledCount },
                    { key: 'qr', label: 'QR 연결' },
                ]}
                value={section}
                onChange={setSection}
                label="카드 관리 항목"
            />

            {section === 'qr' ? (
                <QrLinksPanel />
            ) : (
                <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                        카드는 유료 상품이라 새 회사는 비공개로 시작합니다. 비공개 카드의 주소와 QR은 기업 프로필로 이동합니다.
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                        <Input
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="회사 이름 검색"
                            aria-label="회사 이름 검색"
                            className="h-9 w-full sm:w-64"
                        />
                        <label className="flex h-9 items-center gap-2 text-sm">
                            <input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} className="h-4 w-4" />
                            공개 중인 카드만
                        </label>
                        <span className="text-sm text-muted-foreground tabular-nums">
                            공개 {enabledCount} / 전체 {cards.length}
                        </span>
                    </div>

                    {shown.length === 0 ? (
                        <p className="rounded-xl border bg-card py-10 text-center text-sm text-muted-foreground">조건에 맞는 회사가 없습니다.</p>
                    ) : (
                        <ul className="divide-y rounded-xl border bg-card">
                            {shown.map((card) => (
                                <li key={card.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                                    <div className="min-w-0 flex-1 basis-52">
                                        <p className="truncate font-semibold">{card.name}</p>
                                        <p className="text-xs text-muted-foreground tabular-nums">
                                            {card.theme} 테마 · 최근 30일 방문 {card.views.toLocaleString()}
                                            {card.qrCodes.length > 0 && ` · QR ${card.qrCodes.join(', ')}`}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-4 text-sm">
                                        <Link href={`/admin/companies/${card.id}/card`} className="text-blue-700 hover:underline">
                                            편집
                                        </Link>
                                        <Link href={`/admin/companies/${card.id}/link-analytics`} className="text-blue-700 hover:underline">
                                            통계
                                        </Link>
                                        <a href={card.path} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-700 hover:underline">
                                            {card.enabled ? '카드 보기' : '미리보기'}
                                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                        </a>
                                    </div>
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={card.enabled}
                                        aria-label={`${card.name} 카드 공개`}
                                        disabled={savingId !== null}
                                        onClick={() => toggle(card)}
                                        className="flex w-24 items-center gap-2 rounded-md py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                                    >
                                        <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${card.enabled ? 'bg-emerald-600' : 'bg-slate-300'}`}>
                                            <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${card.enabled ? 'translate-x-5' : ''}`} />
                                        </span>
                                        {card.enabled ? '공개' : '비공개'}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}
