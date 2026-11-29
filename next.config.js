const isDev = process.env.NODE_ENV === 'development';

// 콘텐츠 보안 정책: 외부 스크립트·프레임·데이터 전송처를 쓰는 곳만 허용.
// Next.js 인라인 스크립트(하이드레이션·GA 초기화)는 nonce 없이 쓰므로 'unsafe-inline' 유지 (nonce 방식은 모든 페이지를 동적 렌더링으로 바꿈).
// 기업 로고·매거진 이미지·영상은 외부 https 주소를 그대로 쓰므로 img·media는 https 전체 허용.
const contentSecurityPolicy = [
    "default-src 'self'",
    // news.google.com: Google 선호 출처(Preferred Source) 버튼 스크립트
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://www.googletagmanager.com https://news.google.com https://www.gstatic.com https://va.vercel-scripts.com https://vercel.live`,
    "style-src 'self' 'unsafe-inline' https://www.gstatic.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' blob: https:",
    "font-src 'self' data: https://fonts.gstatic.com",
    // GA4 수집 주소(analytics.google.com, www.google.com/g/collect 포함), 브라우저 직접 업로드(NCP), Vercel 분석
    `connect-src 'self'${isDev ? ' ws: wss:' : ''} https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://*.googletagmanager.com https://www.google.com https://stats.g.doubleclick.net https://news.google.com https://vitals.vercel-insights.com https://kr.object.ncloudstorage.com https://*.kr.object.ncloudstorage.com https://vercel.live wss://ws-us3.pusher.com`,
    "frame-src https://www.youtube-nocookie.com https://www.youtube.com https://news.google.com https://vercel.live",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    // next dev가 루트 AGENTS.md를 만들지 않도록 함 (에이전트 규칙은 .agents/AGENTS.md 한 곳에서 관리)
    agentRules: false,
    // Ensure we can import files from outside if needed, though usually not recommended
    experimental: {
        serverActions: {
            bodySizeLimit: '10mb',
        },
    },
    images: {
        // Vercel 이미지 변환 끔: 업로드 시 sharp로 WebP·1600px 변환하고 목록은 640px 버전을 직접 사용.
        // 자체 서버(NCP) 이전 후 NEXT_PUBLIC_IMAGE_OPTIMIZATION=on으로 Next 내장 최적화를 다시 켠다.
        unoptimized: process.env.NEXT_PUBLIC_IMAGE_OPTIMIZATION !== 'on',
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'kr.object.ncloudstorage.com',
                pathname: '/zinsight-media/**',
            },
            // 기존 Vercel Blob 주소는 마이그레이션 과도기 동안 유지
            {
                protocol: 'https',
                hostname: '*.public.blob.vercel-storage.com',
            },
            {
                protocol: 'https',
                hostname: '**.public.blob.vercel-storage.com',
                port: '',
            },
            {
                protocol: 'https',
                hostname: 'images.unsplash.com',
            }
        ],
    },
    // 기본 보안 헤더: 클릭재킹(관리자 화면 포함)·MIME 스니핑 방지, 외부로 전체 URL(초대 토큰 등) 유출 최소화
    async headers() {
        return [
            {
                source: '/:path*',
                headers: [
                    { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
                    { key: 'X-Content-Type-Options', value: 'nosniff' },
                    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
                    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
                    { key: 'Content-Security-Policy', value: contentSecurityPolicy },
                ],
            },
            // 외부 공유 통계(토큰 주소): 검색 노출 금지, 리퍼러로 토큰 유출 방지, 캐시 금지 (같은 키는 뒤 항목이 덮어씀)
            {
                source: '/share/:path*',
                headers: [
                    { key: 'Referrer-Policy', value: 'no-referrer' },
                    { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
                    { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
                ],
            },
        ];
    },
    // 매거진 섹션 목록 정리: 테크·마케팅 저널·로컬 비즈니스 허브 목록은 매거진 홈으로 통합 (기사 주소는 그대로)
    async redirects() {
        return [
            { source: '/magazine/tech-marketing', destination: '/magazine', statusCode: 301 },
            { source: '/magazine/local', destination: '/magazine', statusCode: 301 },

            // ── 영구 유지: 옛 '인사이트 레이더' 주소 → 기업 프로필(/companies). 지우지 말 것 ──
            // 검색 색인·외부 링크·인쇄된 QR(진사이트 카드 /links)이 옛 주소를 계속 가리키므로 계속 둔다.
            // 쿼리(?q=, ?regionId=)는 그대로 넘어간다. 숫자 ID 주소는 여기서 넘기지 않고
            // src/app/insight-radar/[id]/route.ts가 DB에서 slug를 찾아 최종 주소로 한 번에 보낸다(이중 리다이렉트 방지).
            { source: '/insight-radar', destination: '/companies', statusCode: 301 },
            { source: '/insight-radar/:slug([^/]*[^0-9/][^/]*)/links', destination: '/companies/:slug/links', statusCode: 301 },
            { source: '/insight-radar/:slug([^/]*[^0-9/][^/]*)', destination: '/companies/:slug', statusCode: 301 },
        ];
    },
};

module.exports = nextConfig;
