'use client';

import { useEffect, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { FolderOpen, Loader2, Palette, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StorageImageSelectorModal } from '@/components/admin/storage/StorageImageSelectorModal';
import { getOrganizationCardTheme, saveOrganizationCardTheme } from '@/actions/admin/org-card-theme-actions';
import { useUnsavedGuard } from '@/hooks/use-unsaved-guard';
import { CARD_THEMES, CARD_THEME_INFO, DEFAULT_LEAD_LABEL, LEAD_LABEL_MAX, normalizeHex, normalizeLeadLabel, type CardThemeSettings } from '@/lib/card-theme';

const EMPTY: CardThemeSettings = { theme: 'default', color: null, colorSub: null, logoUrl: null, leadLabel: null };

/** 진사이트 카드 디자인 테마: 테마·대표색·보조색·투명 로고·연락처 버튼 문구를 고르고 저장 전에 미리 본다 */
export function CardThemeEditor({ organizationId, slug, previewKey }: { organizationId: number; slug: string; previewKey: number }) {
    const [value, setValue] = useState<CardThemeSettings>(EMPTY);
    const [saved, setSaved] = useState<CardThemeSettings>(EMPTY);
    const [loading, setLoading] = useState(true);
    const [pickingLogo, setPickingLogo] = useState(false);
    const [isSaving, startSaving] = useTransition();

    useEffect(() => {
        let active = true;
        void getOrganizationCardTheme(organizationId).then((res) => {
            if (!active) return;
            if (res.success) {
                setValue(res.data);
                setSaved(res.data);
            } else toast.error(res.error);
            setLoading(false);
        });
        return () => {
            active = false;
        };
    }, [organizationId]);

    const patch = (next: Partial<CardThemeSettings>) => setValue((prev) => ({ ...prev, ...next }));
    const info = CARD_THEME_INFO[value.theme];
    const themed = value.theme !== 'default';
    const dirty = (['theme', 'color', 'colorSub', 'logoUrl', 'leadLabel'] as const).some((k) => value[k] !== saved[k]);
    useUnsavedGuard(dirty);
    const invalid = themed && [value.color, value.colorSub].some((c) => c && !normalizeHex(c));

    const save = () =>
        startSaving(async () => {
            const res = await saveOrganizationCardTheme(organizationId, value);
            if (res.success) {
                setValue(res.data);
                setSaved(res.data);
                toast.success('카드 테마를 저장했습니다.');
            } else {
                toast.error(res.error);
            }
        });

    const query = new URLSearchParams({ theme: value.theme });
    const color = normalizeHex(value.color);
    const colorSub = normalizeHex(value.colorSub);
    if (color) query.set('color', color);
    if (colorSub) query.set('sub', colorSub);
    if (value.logoUrl) query.set('logo', value.logoUrl);
    const leadLabel = normalizeLeadLabel(value.leadLabel);
    if (leadLabel) query.set('lead', leadLabel);

    return (
        <Card>
            <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                    <Palette className="h-4 w-4 text-blue-600" />
                    진사이트 카드 테마
                </CardTitle>
                <CardDescription>
                    색을 비워 두면 테마 기본색을 씁니다. 글자가 잘 안 보이는 색은 글자색이나 밝기를 자동으로 맞춥니다. 저장하면 공개 카드에 바로 반영됩니다.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {loading ? (
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" /> 불러오는 중…
                    </p>
                ) : (
                    <>
                        <div role="group" aria-label="카드 테마" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {CARD_THEMES.map((id) => (
                                <button
                                    key={id}
                                    type="button"
                                    aria-pressed={value.theme === id}
                                    onClick={() => patch({ theme: id })}
                                    className={`flex items-center gap-3 rounded-lg border p-3 text-left ${value.theme === id ? 'border-blue-600 ring-1 ring-blue-600' : 'hover:bg-slate-50'}`}
                                >
                                    <span className="flex h-9 w-9 shrink-0 overflow-hidden rounded-md border" aria-hidden="true">
                                        <span className="flex-1" style={{ background: CARD_THEME_INFO[id].color }} />
                                        <span className="flex-1" style={{ background: id === 'default' ? '#FFFFFF' : CARD_THEME_INFO[id].colorSub }} />
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block text-sm font-semibold text-slate-900">{CARD_THEME_INFO[id].label}</span>
                                        <span className="block text-xs text-slate-500">{CARD_THEME_INFO[id].description}</span>
                                    </span>
                                </button>
                            ))}
                        </div>

                        <div className="max-w-md">
                            <label htmlFor="card-lead-label" className="mb-1 block text-xs font-semibold text-slate-600">
                                연락처 버튼 문구 (선택)
                            </label>
                            <Input
                                id="card-lead-label"
                                value={value.leadLabel ?? ''}
                                onChange={(e) => patch({ leadLabel: e.target.value || null })}
                                placeholder={`비우면 '${DEFAULT_LEAD_LABEL}'`}
                                maxLength={LEAD_LABEL_MAX}
                                aria-describedby="card-lead-label-help"
                                className="h-9"
                            />
                            <p id="card-lead-label-help" className="mt-1 text-xs text-slate-500">
                                남기면 무엇을 받는지 알 수 있게 적습니다. 예: 도입 상담 받기 ({LEAD_LABEL_MAX}자까지, 모든 테마에 적용)
                            </p>
                        </div>

                        {themed && (
                            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_320px]">
                                <div className="space-y-3">
                                    <ColorField label="대표색" value={value.color} fallback={info.color} onChange={(v) => patch({ color: v })} />
                                    <ColorField
                                        label="보조색"
                                        value={value.colorSub}
                                        fallback={color ?? info.colorSub}
                                        placeholder={color ? '비우면 대표색에서 만듦' : undefined}
                                        onChange={(v) => patch({ colorSub: v })}
                                    />
                                    <div>
                                        <label htmlFor="card-logo-url" className="mb-1 block text-xs font-semibold text-slate-600">
                                            투명 배경 로고 (선택)
                                        </label>
                                        <div className="flex flex-wrap gap-1.5">
                                            <Input
                                                id="card-logo-url"
                                                value={value.logoUrl ?? ''}
                                                onChange={(e) => patch({ logoUrl: e.target.value || null })}
                                                placeholder="비우면 기본 로고를 흰 판 위에 표시"
                                                className="h-9 w-full"
                                            />
                                            <Button type="button" variant="outline" size="sm" onClick={() => setPickingLogo(true)} className="h-9 shrink-0 gap-1 px-2.5 text-xs">
                                                <FolderOpen className="h-3.5 w-3.5" />
                                                보관함
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                                <iframe
                                    key={previewKey}
                                    title="카드 테마 미리보기"
                                    src={`/companies/${encodeURIComponent(slug || String(organizationId))}/links/preview?${query}`}
                                    className="h-[600px] w-full rounded-xl border"
                                />
                            </div>
                        )}

                        <div className="flex items-center justify-end gap-3">
                            {dirty && !invalid && <p className="text-xs font-semibold text-amber-700">저장하지 않은 변경사항이 있습니다.</p>}
                            {invalid && <p className="text-xs text-red-600">색은 #1A2B3C 형식으로 적어 주세요.</p>}
                            <Button type="button" size="sm" onClick={save} disabled={isSaving || invalid || !dirty} className="gap-1">
                                {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                                카드 테마 저장
                            </Button>
                        </div>
                    </>
                )}
            </CardContent>
            <StorageImageSelectorModal isOpen={pickingLogo} accept="image" onClose={() => setPickingLogo(false)} onSelect={(url) => patch({ logoUrl: url })} />
        </Card>
    );
}

function ColorField({
    label,
    value,
    fallback,
    placeholder,
    onChange,
}: {
    label: string;
    value: string | null;
    fallback: string;
    placeholder?: string;
    onChange: (v: string | null) => void;
}) {
    return (
        <div>
            <span className="mb-1 block text-xs font-semibold text-slate-600">{label}</span>
            <div className="flex items-center gap-1.5">
                <input
                    type="color"
                    aria-label={`${label} 고르기`}
                    value={(normalizeHex(value) ?? fallback).toLowerCase()}
                    onChange={(e) => onChange(e.target.value.toUpperCase())}
                    className="h-9 w-11 shrink-0 cursor-pointer rounded-md border bg-white p-1"
                />
                <Input
                    aria-label={`${label} 코드`}
                    value={value ?? ''}
                    onChange={(e) => onChange(e.target.value || null)}
                    placeholder={placeholder ?? `${fallback} (기본)`}
                    maxLength={7}
                    className="h-9 min-w-0 flex-1"
                />
            </div>
        </div>
    );
}
