/**
 * 로그인 뒤 이동할 주소. 관리자 화면 안의 경로만 허용하고 나머지는 /admin.
 * '/\\evil.com', '//evil.com'처럼 브라우저가 외부 주소로 읽는 값은 URL로 해석한 뒤 걸러냄
 */
export function safeAdminCallback(raw: string | null | undefined): string {
    const fallback = '/admin';
    if (!raw) return fallback;
    try {
        const base = 'https://internal.invalid';
        const url = new URL(raw, base);
        if (url.origin !== base) return fallback;
        if (url.pathname !== '/admin' && !url.pathname.startsWith('/admin/')) return fallback;
        return `${url.pathname}${url.search}${url.hash}`;
    } catch {
        return fallback;
    }
}
