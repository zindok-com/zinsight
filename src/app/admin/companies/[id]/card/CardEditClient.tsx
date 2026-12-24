'use client';

import { useState } from 'react';
import { SectionTabs, useSection } from '../SectionTabs';
import { CardThemeEditor } from './CardThemeEditor';
import { OrgLinksManager } from './OrgLinksManager';

const SECTIONS = [
    { key: 'links', label: '링크' },
    { key: 'design', label: '디자인' },
] as const;

export function CardEditClient({ organizationId, slug, initialSection }: { organizationId: number; slug: string; initialSection?: string }) {
    const [section, setSection] = useSection<'links' | 'design'>(SECTIONS, initialSection);
    // 링크를 저장하면 디자인 미리보기도 새로 불러온다
    const [previewKey, setPreviewKey] = useState(0);
    return (
        <div className="max-w-5xl space-y-6">
            <SectionTabs items={SECTIONS} value={section} onChange={setSection} label="카드 편집 항목" />
            <div hidden={section !== 'links'}>
                <OrgLinksManager organizationId={organizationId} onSaved={() => setPreviewKey((k) => k + 1)} />
            </div>
            <div hidden={section !== 'design'}>
                <CardThemeEditor organizationId={organizationId} slug={slug} previewKey={previewKey} />
            </div>
        </div>
    );
}
