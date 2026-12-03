import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { getLocalPosts } from '@/actions/public/magazine-actions';
import RegionHubClient from './RegionHubClient';
import { Building2 } from 'lucide-react';
import { buildSocialMetadata } from '@/lib/site';
import { shortRegionName } from '@/lib/company-profile-meta';

/** 지역 지면 제목 (꼬리 없이 absolute). 지역은 짧은 이름 (안양시 → 안양) */
const regionTitle = (name: string) => `${shortRegionName(name)} 기업 소식 | 진사이트 매거진`;
/** 메타 설명이자 화면 제목 아래 소개글 */
const regionDescription = (name: string) => {
    const n = shortRegionName(name);
    return `진사이트 매거진 ${n} 지면입니다. ${n} 기업과 기관을 취재한 기사와 지원사업 소식을 모아, 지역 기업의 최근 소식을 한곳에서 볼 수 있습니다.`;
};

export const revalidate = 1800; // 30분마다 ISR 재생성
export const dynamicParams = true;

interface PageProps {
    params: Promise<{ region: string }>;
}

export async function generateStaticParams() {
    try {
        const regions = await prisma.region.findMany({
            where: { isActive: true },
            select: { slug: true }
        });

        return regions.map((reg) => ({
            region: reg.slug,
        }));
    } catch (error) {
        console.error('[generateStaticParams] Failed to load regions:', error);
        return [];
    }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { region: regionSlug } = await params;
    const domain = "www.zinsight.co.kr";
    const baseUrl = `https://${domain}`;

    let region = null;
    try {
        region = await prisma.region.findUnique({
            where: { slug: regionSlug }
        });
    } catch (error) {
        console.error('[generateMetadata] Failed to load region:', error);
    }

    if (!region || !region.isActive) {
        return {
            title: 'Region Not Found',
            robots: { index: false, follow: false }
        };
    }

    const title = regionTitle(region.name);
    const description = regionDescription(region.name);
    const path = `/magazine/local/${regionSlug}`;

    return {
        title: { absolute: title },
        description,
        alternates: {
            canonical: `${baseUrl}${path}`,
        },
        ...buildSocialMetadata({ title, description, path }),
    };
}

export default async function LocalRegionPage({ params }: PageProps) {
    const { region: regionSlug } = await params;

    let region = null;
    try {
        region = await prisma.region.findUnique({
            where: { slug: regionSlug }
        });
    } catch (error) {
        console.error('[LocalRegionPage] Failed to load region:', error);
    }

    if (!region || !region.isActive) {
        notFound();
    }

    const posts = await getLocalPosts(regionSlug);
    const localHeadline = posts.find(p => p.isLocalFeatured) || null;
    const regularPosts = localHeadline ? posts.filter(p => p.id !== localHeadline.id) : posts;

    return (
        <div className="min-h-screen bg-zi-surface text-zi-on-surface">
            <div className="mx-auto max-w-zi-container px-4 sm:px-6 py-8 sm:py-12">
                {/* 브레드크럼 */}
                <div className="mb-4 text-xs text-zi-outline font-ui-label flex items-center gap-1.5">
                    <Link href="/magazine" className="hover:text-zi-secondary transition-colors">매거진</Link>
                    <span>&gt;</span>
                    <span className="text-zi-on-surface-variant">{region.name}</span>
                </div>

                <div className="mb-12 flex flex-col md:flex-row items-start sm:items-end justify-between border-b border-zi-divider pb-5 gap-3">
                    <div>
                        <span className="mb-2 block text-ui-label font-ui-label font-semibold text-zi-secondary uppercase tracking-widest flex items-center gap-1.5">
                            <Building2 className="w-4 h-4" /> {region.name} 기업·기관 소식과 지원 정보
                        </span>
                        <h1 className="font-h1 text-[26px] sm:text-[34px] lg:text-h1 text-zi-primary uppercase tracking-tighter">
                            {shortRegionName(region.name)} 지면
                        </h1>
                        <p className="mt-2 max-w-2xl text-body-md text-zi-on-surface-variant break-keep">
                            {regionDescription(region.name)}
                        </p>
                    </div>
                </div>

                {/* 클라이언트 컴포넌트 호출 */}
                <RegionHubClient 
                    regionName={region.name} 
                    regionSlug={region.slug} 
                    posts={regularPosts} 
                    localHeadline={localHeadline}
                />
            </div>
        </div>
    );
}
