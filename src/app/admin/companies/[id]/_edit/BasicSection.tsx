'use client';

import { Building2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CompanyLogoUpload } from '@/components/admin/companies/CompanyLogoUpload';
import type { SectionProps } from './org-form';

export interface Region {
    id: number;
    name: string;
    slug: string;
}

const LISTED_ENTITY_TYPES = ['기업', '공공기관', '대학교', '연구소', '협회/재단', '병원/의료', '기타'];

/** 조직명·주소·분류·로고·추천 여부 */
export function BasicSection({ form, patch, regions }: SectionProps & { regions: Region[] }) {
    return (
        <Card>
            <CardHeader className="pb-4">
                <CardTitle className="text-base flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-blue-600" />
                    조직 기본 정보
                </CardTitle>
                <CardDescription>
                    조직의 명칭, 고유 주소, 법인 분류 및 관할 지역을 설정합니다.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">조직(기업)명 *</Label>
                        <Input
                            value={form.companyName}
                            onChange={e => patch({ companyName: e.target.value })}
                            placeholder="예: 안양산업진흥원, 주식회사 엔조이"
                            className="h-9"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <div className="flex h-6 items-center justify-between">
                            <Label className="text-xs font-semibold">프로필 주소 (slug)</Label>
                            <span className="text-[10px] text-muted-foreground">영문/숫자/하이픈</span>
                        </div>
                        <Input
                            value={form.slug}
                            onChange={e => patch({ slug: e.target.value })}
                            placeholder="예: anyang-industry-promotion"
                            className="h-9"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">조직 형태</Label>
                        <select
                            value={form.entityType}
                            onChange={e => patch({ entityType: e.target.value })}
                            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        >
                            <option value="기업">기업 (일반/스타트업/중소기업)</option>
                            <option value="공공기관">공공기관 / 지방공기업</option>
                            <option value="대학교">대학교 / 산학협력단</option>
                            <option value="연구소">연구소 / 연구기관</option>
                            <option value="협회/재단">협회 / 재단 / 단체</option>
                            <option value="병원/의료">병원 / 의료기관</option>
                            <option value="기타">기타</option>
                            {form.entityType && !LISTED_ENTITY_TYPES.includes(form.entityType) && (
                                <option value={form.entityType}>{form.entityType}</option>
                            )}
                        </select>
                    </div>

                    <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">관할 지역 *</Label>
                        <select
                            value={form.regionId}
                            onChange={e => patch({ regionId: Number(e.target.value) })}
                            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        >
                            {regions.map(r => (
                                <option key={r.id} value={r.id}>
                                    {r.name} ({r.slug})
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                    <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">대표자 성명</Label>
                        <Input
                            value={form.ceoName}
                            onChange={e => patch({ ceoName: e.target.value })}
                            placeholder="홍길동"
                            className="h-9"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">설립 연도</Label>
                        <Input
                            value={form.foundedYear}
                            onChange={e => patch({ foundedYear: e.target.value })}
                            placeholder="예: 2018"
                            className="h-9"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">본사 소재지</Label>
                        <Input
                            value={form.hqLocation}
                            onChange={e => patch({ hqLocation: e.target.value })}
                            placeholder="경기도 안양시 동안구..."
                            className="h-9"
                        />
                    </div>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-2">
                    <Label className="text-xs font-semibold">조직 로고 및 제작용 원본 파일 (SVG, PNG, JPG, WebP / .AI, .EPS, .PDF)</Label>
                    <CompanyLogoUpload
                        logoUrl={form.logoUrl}
                        logoSourceUrl={form.logoSourceUrl}
                        onLogoUrlChange={(url) => patch({ logoUrl: url })}
                        onLogoSourceUrlChange={(url) => patch({ logoSourceUrl: url })}
                    />
                </div>

                <div className="pt-2 flex items-center justify-between p-3 bg-muted/40 rounded-lg border border-dashed">
                    <div className="space-y-0.5">
                        <Label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            기업 프로필 목록 추천 기업으로 등록
                        </Label>
                        <p className="text-[11px] text-muted-foreground">
                            활성화 시 기업 프로필 목록 상단 스포트라이트 영역에 우선 노출됩니다.
                        </p>
                    </div>
                    <input
                        type="checkbox"
                        checked={form.isFeatured}
                        onChange={e => patch({ isFeatured: e.target.checked })}
                        className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                </div>
            </CardContent>
        </Card>
    );
}
