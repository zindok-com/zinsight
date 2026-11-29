import { prisma } from '@/lib/db';

/**
 * 영구 유지: 옛 '인사이트 레이더' 숫자 ID 주소(/insight-radar/123, /insight-radar/123/links)를
 * 기업 프로필 최종 주소(/companies/{slug})로 301 한 번에 보낸다. 지우지 말 것.
 * slug 주소는 next.config.js redirects가 DB 조회 없이 처리하고, 숫자 ID만 여기로 온다.
 */
export async function redirectLegacyProfile(request: Request, idOrSlug: string, suffix: '' | '/links') {
    const raw = decodeURIComponent(idOrSlug);
    let target = raw;

    if (/^\d+$/.test(raw)) {
        const org = await prisma.organization.findUnique({ where: { id: Number(raw) }, select: { slug: true } });
        if (!org) return new Response('Not Found', { status: 404 });
        target = org.slug || raw;
    }

    const url = new URL(request.url);
    const dest = new URL(`/companies/${encodeURIComponent(target)}${suffix}${url.search}`, url);
    return Response.redirect(dest, 301);
}
