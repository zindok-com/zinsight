/**
 * AEO 검증용 조직 데이터 내보내기 (관리자 전용, 읽기만).
 * 워크스페이스의 aeo-check 폴더(AI 답변 노출 기록)에서 대상 등록부·질문 세트 기준 정보·정확도 판정의 근거로 쓴다.
 *
 * GET /admin/companies/aeo-export?format=csv          전체 조직 요약 (앞 8열은 aeo-check data/orgs.csv와 같은 순서)
 * GET /admin/companies/aeo-export?format=json         전체 조직 상세 (프로필 사실 + 공식 채널 + 공개 기사)
 * GET /admin/companies/aeo-export?format=json&id=235  한 조직 상세
 *
 * 공개 프로필에 보이는 정보만 담는다. 문의 이메일·전화, 받은 연락처, 통계는 넣지 않는다.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { isAdminRequest } from '@/lib/admin-auth';
import { toCsv } from '@/lib/csv';
import { SITE_BASE_URL, getMagazinePostPath } from '@/lib/site';
import { publicOrganizationPath, PUBLIC_ORGANIZATION_WHERE } from '@/lib/public-organization';
import { channelText, channelTypeOf } from '@/lib/org-channels';

export const dynamic = 'force-dynamic';

/** 한국 시간 날짜 YYYY-MM-DD */
const kstDate = (d: Date | null | undefined) =>
    d ? new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(d) : null;

const strings = (v: unknown): string[] =>
    Array.isArray(v) ? v.map((x) => (typeof x === 'string' ? x.trim() : '')).filter(Boolean) : [];

export async function GET(request: Request) {
    // proxy 보호에 더한 이중 확인
    if (!(await isAdminRequest())) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = new URL(request.url).searchParams;
    const format = params.get('format') === 'json' ? 'json' : 'csv';
    const idParam = params.get('id');
    const id = idParam && /^\d+$/.test(idParam) ? Number(idParam) : null;
    if (idParam && id === null) {
        return NextResponse.json({ error: 'id는 숫자여야 합니다' }, { status: 400 });
    }

    const orgs = await prisma.organization.findMany({
        where: { ...PUBLIC_ORGANIZATION_WHERE, ...(id !== null ? { id } : {}) },
        orderBy: { id: 'asc' },
        select: {
            id: true,
            company_name: true,
            slug: true,
            aliases: true,
            entity_type: true,
            tagline: true,
            business_summary: true,
            core_keywords: true,
            founded_year: true,
            hq_location: true,
            ceo_name: true,
            key_references: true,
            company_url: true,
            created_at: true,
            updated_at: true,
            region: { select: { name: true, slug: true } },
            channels: {
                where: { deleted_at: null },
                orderBy: [{ is_primary: 'desc' }, { sort_order: 'asc' }, { id: 'asc' }],
                select: { channel_type: true, label: true, url: true, is_primary: true },
            },
            magazinePosts: {
                where: { magazinePost: { status: 'PUBLISHED', deletedAt: null } },
                select: {
                    magazinePost: {
                        select: {
                            id: true,
                            title: true,
                            slug: true,
                            summary: true,
                            publishedAt: true,
                            createdAt: true,
                            updatedAt: true,
                            category: { select: { name: true, isLocal: true } },
                            region: { select: { slug: true } },
                        },
                    },
                },
            },
        },
    });
    if (id !== null && orgs.length === 0) {
        return NextResponse.json({ error: '조직을 찾을 수 없습니다' }, { status: 404 });
    }

    const exportedAt = new Date();
    const data = orgs.map((o) => {
        const articles = o.magazinePosts
            .map(({ magazinePost: p }) => ({
                id: p.id,
                title: p.title,
                url: `${SITE_BASE_URL}${getMagazinePostPath(p)}`,
                publishedAt: kstDate(p.publishedAt ?? p.createdAt),
                updatedAt: kstDate(p.updatedAt),
                category: p.category?.name ?? null,
                summary: p.summary?.trim() || null,
            }))
            .sort((a, b) => (a.publishedAt ?? '').localeCompare(b.publishedAt ?? '') || a.id - b.id);
        const channels = o.channels.map((c) => {
            const type = channelTypeOf(c.channel_type);
            return { type, label: channelText(type, c.label), url: c.url, primary: c.is_primary };
        });
        return {
            id: o.id,
            slug: o.slug,
            name: o.company_name,
            aliases: strings(o.aliases),
            entityType: o.entity_type,
            tagline: o.tagline?.trim() || null,
            businessSummary: o.business_summary?.trim() || null,
            coreKeywords: strings(o.core_keywords),
            foundedYear: o.founded_year?.trim() || null,
            hqLocation: o.hq_location?.trim() || null,
            ceoName: o.ceo_name?.trim() || null,
            region: o.region?.name ?? null,
            profileUrl: `${SITE_BASE_URL}${publicOrganizationPath(o)}`,
            homepage: channels.find((c) => c.primary)?.url ?? o.company_url ?? null,
            channels,
            keyReferences: o.key_references ?? null,
            registeredAt: kstDate(o.created_at),
            profileUpdatedAt: kstDate(o.updated_at),
            firstArticleAt: articles[0]?.publishedAt ?? null,
            latestArticleAt: articles.at(-1)?.publishedAt ?? null,
            articles,
        };
    });

    const stamp = kstDate(exportedAt)!.replace(/-/g, '');
    const base = id !== null ? `zinsight-org-${data[0].slug ?? data[0].id}` : 'zinsight-orgs';

    if (format === 'json') {
        const body = JSON.stringify(
            {
                source: 'zinsight',
                exportedAt: exportedAt.toISOString(),
                note:
                    '진사이트 공개 기업 프로필·공개 기사 기준, 날짜는 한국 시간. registeredAt = 진사이트 DB에 조직이 만들어진 날. 조직 등록 기능보다 먼저 쓴 기사가 있으면 firstArticleAt이 더 이르며, 진사이트 노출 시작은 둘 중 이른 날로 본다.',
                count: data.length,
                organizations: data,
            },
            null,
            2
        );
        return new NextResponse(body, {
            headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Content-Disposition': `attachment; filename="${base}-${stamp}.json"`,
                'Cache-Control': 'no-store',
            },
        });
    }

    // 앞 8열 = aeo-check data/orgs.csv (group·note는 aeo-check에서 사람이 채움)
    const header = [
        'org_slug',
        'name',
        'group',
        'region',
        'industry',
        'zinsight_registered_at',
        'first_article_at',
        'note',
        'org_id',
        'aliases',
        'hq_location',
        'tagline',
        'founded_year',
        'homepage',
        'profile_url',
        'article_count',
        'latest_article_at',
        'article_urls',
    ];
    const rows = data.map((o) => [
        o.slug ?? '',
        o.name,
        '',
        o.region ?? '',
        o.entityType,
        o.registeredAt,
        o.firstArticleAt,
        '',
        o.id,
        o.aliases.join('; '),
        o.hqLocation,
        o.tagline,
        o.foundedYear,
        o.homepage,
        o.profileUrl,
        o.articles.length,
        o.latestArticleAt,
        o.articles.map((a) => a.url).join('; '),
    ]);
    return new NextResponse('﻿' + toCsv([header, ...rows]), {
        headers: {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': `attachment; filename="${base}-${stamp}.csv"`,
            'Cache-Control': 'no-store',
        },
    });
}
