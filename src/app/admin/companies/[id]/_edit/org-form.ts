import type { updateCompany } from '@/actions/company-actions';
import { resolveOrgChannels, type ChannelRow } from '@/lib/org-channels';
import { channelInputsOf, channelRowsFrom, type ChannelEditorRow } from '../OfficialChannelsEditor';

export interface CompanyData {
    id: number;
    company_name: string;
    slug: string | null;
    entity_type: string | null;
    company_url: string | null;
    logo_url?: string | null;
    logo_source_url?: string | null;
    video_url?: string | null;
    video_poster_url?: string | null;
    brochure_url?: string | null;
    extra_materials?: unknown;
    inquiry_url?: string | null;
    contact_email?: string | null;
    contact_phone?: string | null;
    tagline?: string | null;
    business_summary: string | null;
    core_keywords: unknown;
    founded_year: string | null;
    hq_location: string | null;
    ceo_name: string | null;
    key_references: unknown;
    aliases: unknown;
    backlinks: unknown;
    channels?: ChannelRow[];
    is_featured: boolean;
    region_id: number;
}

/** 프로필 편집 화면의 입력값. 섹션이 나뉘어 있어도 저장은 한 번에 한다 */
export interface OrgForm {
    companyName: string;
    slug: string;
    entityType: string;
    regionId: number;
    ceoName: string;
    foundedYear: string;
    hqLocation: string;
    logoUrl: string;
    logoSourceUrl: string;
    isFeatured: boolean;
    tagline: string;
    businessSummary: string;
    kwProducts: string;
    kwTechnology: string;
    kwTargetMarket: string;
    aliases: string;
    keyReferences: string;
    videoUrl: string;
    videoPosterUrl: string;
    channelRows: ChannelEditorRow[];
    inquiryUrl: string;
    contactEmail: string;
    contactPhone: string;
}

export interface SectionProps {
    form: OrgForm;
    patch: (next: Partial<OrgForm>) => void;
}

const splitComma = (s: string) => s.split(',').map((v) => v.trim()).filter(Boolean);

function parseJson(val: unknown): unknown {
    if (typeof val !== 'string') return val;
    try {
        return JSON.parse(val);
    } catch {
        return val;
    }
}

function commaText(val: unknown): string {
    const parsed = parseJson(val);
    if (Array.isArray(parsed)) return parsed.join(', ');
    return typeof val === 'string' ? val.split(/[\n,]/).map((s) => s.trim()).filter(Boolean).join(', ') : '';
}

function linesText(val: unknown): string {
    const parsed = parseJson(val);
    if (Array.isArray(parsed)) return parsed.join('\n');
    return typeof val === 'string' ? val : '';
}

/** 서버가 형식을 고쳐 저장하는 값. 저장 뒤 실제 저장된 값으로 다시 채운다 */
export function savedFieldsOf(c: CompanyData) {
    return {
        slug: c.slug || '',
        videoUrl: c.video_url || '',
        videoPosterUrl: c.video_poster_url || '',
        inquiryUrl: c.inquiry_url || '',
        contactEmail: c.contact_email || '',
        contactPhone: c.contact_phone || '',
        // 저장된 채널이 없으면(이전 전) 홈페이지·외부 링크·소개자료로 만든 목록을 보여 주고, 저장하면 채널로 옮겨짐
        channelRows: channelRowsFrom(resolveOrgChannels(c.channels, c)),
    } satisfies Partial<OrgForm>;
}

export function formFrom(c: CompanyData): OrgForm {
    const kw = (parseJson(c.core_keywords) ?? {}) as Record<string, unknown>;
    const kwText = (key: string) => (Array.isArray(kw[key]) ? (kw[key] as unknown[]).join(', ') : '');
    return {
        companyName: c.company_name || '',
        entityType: c.entity_type || '기업',
        regionId: c.region_id,
        ceoName: c.ceo_name || '',
        foundedYear: c.founded_year || '',
        hqLocation: c.hq_location || '',
        logoUrl: c.logo_url || '',
        logoSourceUrl: c.logo_source_url || '',
        isFeatured: c.is_featured,
        tagline: c.tagline || '',
        businessSummary: c.business_summary || '',
        kwProducts: kwText('products'),
        kwTechnology: kwText('technology'),
        kwTargetMarket: kwText('target_market'),
        aliases: commaText(c.aliases),
        keyReferences: linesText(c.key_references),
        ...savedFieldsOf(c),
    };
}

/** updateCompany에 보낼 값. 저장 전후 비교(변경 여부)에도 쓴다 */
export function payloadOf(f: OrgForm): Parameters<typeof updateCompany>[2] {
    return {
        company_name: f.companyName.trim(),
        slug: f.slug.trim(),
        entity_type: f.entityType,
        channels: channelInputsOf(f.channelRows),
        business_summary: f.businessSummary.trim(),
        founded_year: f.foundedYear.trim(),
        hq_location: f.hqLocation.trim(),
        ceo_name: f.ceoName.trim(),
        core_keywords: {
            products: splitComma(f.kwProducts),
            technology: splitComma(f.kwTechnology),
            target_market: splitComma(f.kwTargetMarket),
        },
        aliases: f.aliases.split(/[\n,]/).map((s) => s.trim()).filter(Boolean),
        key_references: f.keyReferences
            .split('\n')
            .map((s) => s.replace(/^[•\-*▪]\s*/, '').trim())
            .filter(Boolean),
        is_featured: f.isFeatured,
        logo_url: f.logoUrl.trim() || null,
        logo_source_url: f.logoSourceUrl.trim() || null,
        video_url: f.videoUrl.trim() || null,
        video_poster_url: f.videoPosterUrl.trim() || null,
        inquiry_url: f.inquiryUrl.trim() || null,
        contact_email: f.contactEmail.trim() || null,
        contact_phone: f.contactPhone.trim() || null,
        tagline: f.tagline.trim() || null,
    };
}

/** 저장 여부 비교용 문자열 (지역은 payload 밖에서 따로 보내므로 함께 넣는다) */
export const snapshotOf = (f: OrgForm) => JSON.stringify([f.regionId, payloadOf(f)]);
