'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { updateCompany } from '@/actions/company-actions';
import { useUnsavedGuard } from '@/hooks/use-unsaved-guard';
import { prepareChannels } from '@/lib/org-channels';
import { channelInputsOf } from './OfficialChannelsEditor';
import { ChannelNewsManager } from './ChannelNewsManager';
import { CompanyArticlesPanel, type LinkedArticle } from './CompanyArticlesPanel';
import { OrgAdminHeader } from './OrgAdminHeader';
import { SectionTabs, useSection, type SectionItem } from './SectionTabs';
import { BasicSection, type Region } from './_edit/BasicSection';
import { ContactSection } from './_edit/ContactSection';
import { IntroSection } from './_edit/IntroSection';
import { formFrom, payloadOf, savedFieldsOf, snapshotOf, type CompanyData, type OrgForm } from './_edit/org-form';

type SectionKey = 'basic' | 'intro' | 'contact' | 'articles';

interface Props {
    company: CompanyData & {
        region: Region | null;
        magazinePosts: Array<{ magazinePost: LinkedArticle }>;
        _count: { linkPageLeads: number };
    };
    regions: Region[];
    initialSection?: string;
}

/** 프로필 편집: 섹션으로 나눠 보여 주지만 입력값은 하나이고 저장도 한 번에 한다 */
export function CompanyEditClient({ company, regions, initialSection }: Props) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [form, setForm] = useState<OrgForm>(() => formFrom(company));
    const [savedSnapshot, setSavedSnapshot] = useState(() => snapshotOf(form));
    const dirty = snapshotOf(form) !== savedSnapshot;
    useUnsavedGuard(dirty);

    const articles = company.magazinePosts.map((p) => p.magazinePost);
    const sections: Array<SectionItem<SectionKey>> = [
        { key: 'basic', label: '기본 정보' },
        { key: 'intro', label: '소개·영상' },
        { key: 'contact', label: '채널·문의' },
        { key: 'articles', label: '기사', count: articles.length },
    ];
    const [section, setSection] = useSection(sections, initialSection);

    const patch = (next: Partial<OrgForm>) => setForm((prev) => ({ ...prev, ...next }));

    const handleSave = () => {
        // 오류가 있는 섹션을 열어 어디를 고쳐야 하는지 보이게 한다
        if (!form.companyName.trim()) {
            setSection('basic');
            toast.error('조직명은 필수입니다.');
            return;
        }
        const prepared = prepareChannels(channelInputsOf(form.channelRows));
        if (!prepared.ok) {
            setSection('contact');
            toast.error(prepared.error);
            return;
        }
        startTransition(async () => {
            const res = await updateCompany(company.id, form.regionId, payloadOf(form));
            if (!res.success || !res.company) {
                toast.error(res.error || '저장에 실패했습니다.');
                return;
            }
            const saved = savedFieldsOf(res.company);
            // 형식이 맞지 않아 서버가 비운 칸은 알려 준다
            const dropped = (
                [
                    ['videoUrl', '소개 영상'],
                    ['videoPosterUrl', '영상 포스터'],
                    ['inquiryUrl', '문의하기 연결처'],
                    ['contactEmail', '문의 이메일'],
                    ['contactPhone', '문의 전화'],
                ] as const
            ).filter(([key]) => form[key].trim() && !saved[key]);
            const next = { ...form, ...saved };
            setForm(next);
            setSavedSnapshot(snapshotOf(next));
            if (dropped.length > 0) toast.warning(`저장했지만 형식이 맞지 않아 비워진 칸이 있습니다: ${dropped.map(([, label]) => label).join(', ')}`);
            else toast.success('조직 정보가 저장되었습니다.');
            router.refresh();
        });
    };

    return (
        <div className="space-y-6">
            <OrgAdminHeader
                org={{ id: company.id, name: company.company_name, slug: company.slug, regionName: company.region?.name ?? null, isFeatured: company.is_featured }}
                active="edit"
                unreadLeads={company._count.linkPageLeads}
            />

            <SectionTabs items={sections} value={section} onChange={setSection} label="프로필 편집 항목" />

            {/* 저장 중에는 입력을 잠가 저장 결과가 새 입력을 덮어쓰지 않게 한다. 숨긴 섹션도 화면에 남겨 업로드·입력 상태를 유지 */}
            <fieldset disabled={isPending} className="min-w-0 max-w-5xl">
                <div hidden={section !== 'basic'}>
                    <BasicSection form={form} patch={patch} regions={regions} />
                </div>
                <div hidden={section !== 'intro'}>
                    <IntroSection form={form} patch={patch} />
                </div>
                <div hidden={section !== 'contact'} className="space-y-6">
                    <ContactSection form={form} patch={patch} />
                    <ChannelNewsManager organizationId={company.id} reloadKey={savedSnapshot} />
                </div>
                <div hidden={section !== 'articles'}>
                    <CompanyArticlesPanel articles={articles} />
                </div>
            </fieldset>

            {(section !== 'articles' || dirty) && (
                <div className="sticky bottom-3 z-20 flex max-w-5xl items-center justify-between gap-3 rounded-xl border bg-card/95 px-4 py-3 shadow-lg backdrop-blur">
                    <p role="status" className={`text-xs ${dirty ? 'font-semibold text-amber-700' : 'text-muted-foreground'}`}>
                        {dirty ? '저장하지 않은 변경사항이 있습니다.' : '모든 섹션이 한 번에 저장됩니다.'}
                    </p>
                    <Button size="sm" onClick={handleSave} disabled={isPending || !dirty} className="shrink-0 gap-1.5 bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700">
                        {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                        변경사항 저장
                    </Button>
                </div>
            )}
        </div>
    );
}
