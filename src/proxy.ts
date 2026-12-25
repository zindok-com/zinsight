import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyTokenEdge } from '@/lib/edge-token';
import { LOCAL_TEST_TOKEN } from '@/lib/token-config';

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const authToken = request.cookies.get('auth_token');

    // ── 로컬 테스트 환경 감지 (next dev 모드에서만. Host 헤더는 위조 가능하므로 사용하지 않음) ──
    const isLocalTest = process.env.NODE_ENV === 'development';

    // ── 운영 환경 non-www -> www 301 영구 리다이렉트 (모든 라우트 최우선 적용) ──
    if (!isLocalTest && request.nextUrl.hostname === 'zinsight.co.kr') {
        const url = request.nextUrl.clone();
        url.hostname = 'www.zinsight.co.kr';
        url.protocol = 'https:';
        return NextResponse.redirect(url, 301);
    }

    // ── 인증이 필요한 경로: /admin 하위 전체 및 관리자 전용 API ──
    const isAdminApi = pathname.startsWith('/api/companies');
    const isAdminPath = pathname.startsWith('/admin') || isAdminApi;
    // 여기서는 서명·만료만 확인. 끊긴 세션(session_version)은 각 화면·액션의 requireAdmin*이 DB로 확인
    const session = authToken ? await verifyTokenEdge(authToken.value) : null;
    const isAuthenticated = session !== null;

    // ── 인증 관련 예외 경로 ──
    const isLoginPage = pathname === '/login';

    // /admin 경로에 비인증 상태로 접근하면 /login으로 리다이렉트 (로컬 테스트 환경 제외)
    if (isAdminPath && !isAuthenticated && !isLocalTest) {
        if (isAdminApi) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const loginUrl = new URL('/login', request.url);
        loginUrl.searchParams.set('callbackUrl', pathname);
        return NextResponse.redirect(loginUrl);
    }

    // OTP 등록 전의 제한 세션은 보안 설정 화면만 열 수 있음
    if (session?.setup === true && pathname.startsWith('/admin') && pathname !== '/admin/settings' && !isLocalTest) {
        return NextResponse.redirect(new URL('/admin/settings', request.url));
    }

    // 이미 로그인한 상태에서 /login 접근 시 /admin으로 리다이렉트 (로컬 테스트 환경 제외)
    // expired=1은 끊긴 세션이 돌아온 것이므로 그대로 로그인 화면을 보여 줌 (무한 이동 방지)
    if (isLoginPage && isAuthenticated && !request.nextUrl.searchParams.has('expired') && !isLocalTest) {
        return NextResponse.redirect(new URL('/admin', request.url));
    }

    const response = NextResponse.next();

    // 로컬 테스트용 토큰 및 환경 쿠키 설정
    if (isLocalTest) {
        if (!isAuthenticated) {
            response.cookies.set('auth_token', LOCAL_TEST_TOKEN, { path: '/' });
        }
        response.cookies.set('is_local_test', 'true', { path: '/' });
    }


    return response;
}

export const config = {
    matcher: [
        /*
         * 아래 경로를 제외한 모든 요청에 미들웨어 적용:
         * - _next/static (정적 파일)
         * - _next/image (이미지 최적화)
         * - favicon.ico
         * - sitemap.xml, robots.txt, rss.xml (SEO 크롤러 필수 경로)
         * - /img/, /public/ (정적 에셋)
         * - /.well-known/ (도메인 인증)
         */
        '/((?!_next/static|_next/image|favicon.ico|icon.*|apple-touch-icon.*|sitemap\\.xml|robots\\.txt|rss\\.xml|\\.well-known|img/).*)',
    ],
};
