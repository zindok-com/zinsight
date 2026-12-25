'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { registerOrganizationCard, setOrganizationCardEnabled, unregisterOrganizationCard } from '@/actions/admin/org-card-actions';
import { SectionTabs, useSection } from '../companies/[id]/SectionTabs';
import { QrLinksPanel } from './QrLinksPanel';

export interface CardRow {
    id: number;
    name: string;
    /** 공개 카드면 실제 카드로, 비공개면 미리보기로 이어지는 주소 */
    path: string;
    /** 카드 등록 시각. null이면 미등록 */
    registeredAt: string | null;
    enabled: boolean;
    theme: string;
    /** 이 회사 카드로 연결된 사용 중 QR 코드 */
    qrCodes: string[];
    views: number;
}

type SectionKey = 'cards' | 'qr';

const formatDate = (iso: string) => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium' }).format(new Date(iso));
const matches = (name: string, query: string) => name.toLowerCase().includes(query.trim().toLowerCase());

export function CardsAdminClient({ cards: initial, initialSection }: { cards: CardRow[]; initialSection?: string }) {
    const confirm = useConfirm();
    const [rows, setRows] = useState(initial);
    const [query, setQuery] = useState('');
    const [openOnly, setOpenOnly] = useState(false);
    const [savingId, setSavingId] = useState<number | null>(null);
    const [section, setSection] = useSection<SectionKey>(
        [
            { key: 'cards', label: '카드' },
            { key: 'qr', label: 'QR 연결' },
        ],
        initialSection
    );
    const cards = rows.filter((c) => c.registeredAt !== null);
    const enabledCount = cards.filter((c) => c.enabled).length;
    const shown = cards.filter((c) => (!openOnly || c.enabled) && matches(c.name, query));
    const patchRow = (id: number, patch: Partial<CardRow>) => setRows((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    const qrNotice = (card: CardRow) => (card.qrCodes.length > 0 ? ` 연결된 QR ${card.qrCodes.length}개도 프로필로 이동합니다.` : '');

    /** 저장 중에는 다른 버튼을 잠그고, 실패하면 화면을 그대로 둔다 */
    const run = async (id: number, action: () => Promise<void>) => {
        setSavingId(id);
        try {
            await action();
        } catch {
            toast.error('저장하지 못했습니다. 다시 시도해 주세요.');
        } finally {
            setSavingId(null);
        }
    };

    const register = (card: CardRow) =>
        run(card.id, async () => {
            const res = await registerOrganizationCard(card.id);
            if (!res.success) {
                toast.error(res.error);
                return;
            }
            patchRow(card.id, { registeredAt: res.registeredAt, enabled: false });
            toast.success(`${card.name} 카드를 등록했습니다. 준비되면 공개로 바꿔 주세요.`);
        });

    const unregister = async (card: CardRow) => {
        const ok = await confirm(
            `"${card.name}" 카드 등록을 해제하면 목록에서 빠지고 카드 주소가 기업 프로필로 이동합니다.${qrNotice(card)} 카드 설정과 통계는 남습니다. 계속할까요?`
        );
        if (!ok) return;
        await run(card.id, async () => {
            const res = await unregisterOrganizationCard(card.id);
            if (!res.success) {
                toast.error(res.error);
                return;
            }
            patchRow(card.id, { registeredAt: null, enabled: false });
            toast.success(`${card.name} 카드 등록을 해제했습니다.`);
        });
    };

    const toggle = async (card: CardRow) => {
        const enabled = !card.enabled;
        if (!enabled) {
            if (!(await confirm(`"${card.name}" 카드를 비공개로 바꾸면 카드 주소가 기업 프로필로 이동합니다.${qrNotice(card)} 계속할까요?`))) return;
        }
        await run(card.id, async () => {
            const res = await setOrganizationCardEnabled(card.id, enabled);
            if (!res.success) {
                toast.error(res.error);
                return;
            }
            patchRow(card.id, { enabled });
            toast.success(`${card.name} 카드를 ${enabled ? '공개했습니다' : '비공개로 바꿨습니다'}.`);
        });
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">진사이트 카드 관리</h1>
                    <p className="mt-1 text-muted-foreground">카드를 이용하는 회사를 등록하고, 명함·SNS에 쓰는 QR 연결을 관리합니다.</p>
                </div>
                {section === 'cards' && (
                    <RegisterDialog candidates={rows.filter((c) => c.registeredAt === null)} disabled={savingId !== null} onRegister={register} />
                )}
            </div>

            <SectionTabs
                items={[
                    { key: 'cards', label: '카드', count: cards.length },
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
                        등록한 카드는 비공개로 시작합니다. 비공개이거나 등록하지 않은 회사의 카드 주소와 QR은 기업 프로필로 이동합니다.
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
                            공개 {enabledCount} / 등록 {cards.length}
                        </span>
                    </div>

                    {shown.length === 0 ? (
                        <p className="rounded-xl border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
                            {cards.length === 0 ? "등록한 카드가 없습니다. '카드 등록'에서 회사를 골라 주세요." : '조건에 맞는 회사가 없습니다.'}
                        </p>
                    ) : (
                        <ul className="divide-y rounded-xl border bg-card">
                            {shown.map((card) => (
                                <li key={card.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                                    <div className="min-w-0 flex-1 basis-52">
                                        <p className="truncate font-semibold">{card.name}</p>
                                        <p className="text-xs text-muted-foreground tabular-nums">
                                            {card.registeredAt && `${formatDate(card.registeredAt)} 등록 · `}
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
                                        <button
                                            type="button"
                                            disabled={savingId !== null}
                                            onClick={() => unregister(card)}
                                            aria-label={`${card.name} 카드 등록 해제`}
                                            className="text-muted-foreground hover:text-red-600 hover:underline disabled:opacity-50"
                                        >
                                            등록 해제
                                        </button>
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

/** 아직 등록하지 않은 회사 고르기. 등록 전에도 카드가 어떻게 나오는지 미리 볼 수 있다 */
function RegisterDialog({ candidates, disabled, onRegister }: { candidates: CardRow[]; disabled: boolean; onRegister: (card: CardRow) => void }) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const change = (next: boolean) => {
        setOpen(next);
        if (!next) setQuery('');
    };
    const shown = candidates.filter((c) => matches(c.name, query));
    return (
        <Dialog open={open} onOpenChange={change}>
            <DialogTrigger asChild>
                <Button className="gap-1.5">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    카드 등록
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>카드 등록</DialogTitle>
                    <DialogDescription>카드를 이용할 회사를 고릅니다. 등록해도 공개로 바꾸기 전에는 열리지 않습니다.</DialogDescription>
                </DialogHeader>
                <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="회사 이름 검색" aria-label="등록할 회사 이름 검색" className="h-9" />
                {shown.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                        {candidates.length === 0 ? '모든 회사가 등록되어 있습니다.' : '조건에 맞는 회사가 없습니다.'}
                    </p>
                ) : (
                    <ul className="max-h-[50vh] divide-y overflow-y-auto rounded-lg border">
                        {shown.map((card) => (
                            <li key={card.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                                <span className="min-w-0 flex-1 break-keep font-medium">{card.name}</span>
                                <a href={card.path} target="_blank" rel="noreferrer" className="shrink-0 text-blue-700 hover:underline">
                                    미리보기
                                </a>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={disabled}
                                    onClick={() => {
                                        change(false);
                                        onRegister(card);
                                    }}
                                    aria-label={`${card.name} 카드 등록`}
                                    className="shrink-0"
                                >
                                    등록
                                </Button>
                            </li>
                        ))}
                    </ul>
                )}
            </DialogContent>
        </Dialog>
    );
}
