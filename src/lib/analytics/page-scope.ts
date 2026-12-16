/**
 * GA4·Search Console 조회 범위.
 * - 기사: slug 문자열 (주소에 slug가 들어간 페이지)
 * - 기업 프로필·기사 묶음: '^/'로 시작하는 경로 정규식 (profilePageScope, articlePagesScope)
 *   slug 포함 조건이면 'zindok' 프로필에 'zindok-…' 기사 조회·검색 노출·링크 클릭이 섞여 들어간다.
 */

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * 기업 프로필 페이지만 가리키는 경로 정규식.
 * 지금 주소 /companies/{slug}와, 2026년 이름 변경 전 옛 주소 /insight-radar/{slug}·/insight-radar/{숫자 ID}를 함께 센다.
 * 진사이트 카드(/links)는 경로가 달라 자동으로 빠진다.
 */
export function profilePageScope(slug: string | null | undefined, id: number): string {
    const keys = [...new Set([slug, String(id)].filter((k): k is string => !!k))].map(escapeRegex);
    return `^/(companies|insight-radar)/(${keys.join('|')})/?$`;
}

export function isExactPagePath(scope: string): boolean {
    return scope.startsWith('^/');
}

/** GA4 pagePath(쿼리 없는 경로)용 */
export function exactPathRegex(scope: string): string {
    return scope;
}

/** Search Console page(전체 URL)용: 도메인 무관 */
export function exactUrlRegex(scope: string): string {
    return `^https?://[^/]+/${scope.slice(2)}`;
}

/**
 * 여러 기사 페이지를 한 번에 가리키는 경로 정규식 (조직 통합 리포트용).
 * /magazine/{slug}, /magazine/tech-marketing/{slug}, /magazine/local/{지역}/{slug} 모두 포함
 * (getBatchArticlesStats의 '주소가 /{slug}로 끝남' 규칙과 같음)
 */
export function articlePagesScope(slugs: string[]): string | null {
    const keys = [...new Set(slugs.filter(Boolean))].map(escapeRegex);
    if (keys.length === 0) return null;
    return `^/magazine/(.+/)?(${keys.join('|')})/?$`;
}
