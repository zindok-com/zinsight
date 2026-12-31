import type { Config } from "tailwindcss";

/**
 * 진사이트 색 체계 (B안, 2026-11 확정). 공개 화면 색은 여기서만 바꾼다.
 * 대비(WCAG): 흰 배경 위 text 16.5 · sub 7.2 · meta 5.4 · brand 5.9, navy 위 onNavy 11.2 · onNavyLabel 9.1, 협찬 배지 6.1
 * 로고 에셋(public/icon.svg)에는 블루가 없어(남색 #16213E·흰색) brand는 지정값을 쓴다.
 */
export const ziColors = {
    brand: "#1A5FD0", // 강조색: 링크·주 버튼·카테고리 라벨·STEP 번호
    brandHover: "#0F47A8",
    navy: "#0B1F3A", // 히어로·푸터 배경, 제목 글자
    text: "#0B1F3A",
    textSub: "#4A5873",
    textMeta: "#5B6B86",
    nav: "#33415C", // 헤더 메뉴 글자
    line: "#E3E9F3",
    tint: "#F6F8FB", // 교차 섹션 배경
    chip: "#E4EEFD", // 아이콘 칩 배경
    onNavy: "#C9D6EA", // 남색 위 본문
    onNavyLabel: "#9EC2FF", // 남색 위 라벨(eyebrow)
    sponsorBg: "#FFF1DB", // 협찬 배지 (브랜드색과 분리)
    sponsorText: "#8A4B00",
} as const;

const config = {
    darkMode: ["class"],
    content: [
        './pages/**/*.{ts,tsx}',
        './components/**/*.{ts,tsx}',
        './app/**/*.{ts,tsx}',
        './src/**/*.{ts,tsx}',
    ],
    prefix: "",
    theme: {
        container: {
            center: true,
            padding: "2rem",
            screens: {
                "2xl": "1400px",
            },
        },
        extend: {
            colors: {
                border: "hsl(var(--border))",
                input: "hsl(var(--input))",
                ring: "hsl(var(--ring))",
                background: "hsl(var(--background))",
                foreground: "hsl(var(--foreground))",
                primary: {
                    DEFAULT: "hsl(var(--primary))",
                    foreground: "hsl(var(--primary-foreground))",
                },
                secondary: {
                    DEFAULT: "hsl(var(--secondary))",
                    foreground: "hsl(var(--secondary-foreground))",
                },
                destructive: {
                    DEFAULT: "hsl(var(--destructive))",
                    foreground: "hsl(var(--destructive-foreground))",
                },
                muted: {
                    DEFAULT: "hsl(var(--muted))",
                    foreground: "hsl(var(--muted-foreground))",
                },
                accent: {
                    DEFAULT: "hsl(var(--accent))",
                    foreground: "hsl(var(--accent-foreground))",
                },
                popover: {
                    DEFAULT: "hsl(var(--popover))",
                    foreground: "hsl(var(--popover-foreground))",
                },
                card: {
                    DEFAULT: "hsl(var(--card))",
                    foreground: "hsl(var(--card-foreground))",
                },
                // ── 진사이트 색 체계 (B안: 남색 히어로·흰 헤더). 값은 파일 위 ziColors 한 곳에서만 정한다 ──
                "zi-brand": { DEFAULT: ziColors.brand, hover: ziColors.brandHover },
                "zi-navy": ziColors.navy,
                "zi-text": { DEFAULT: ziColors.text, sub: ziColors.textSub, meta: ziColors.textMeta },
                "zi-nav": ziColors.nav,
                "zi-line": ziColors.line,
                "zi-tint": ziColors.tint,
                "zi-chip": ziColors.chip,
                "zi-on-navy": { DEFAULT: ziColors.onNavy, label: ziColors.onNavyLabel },
                "zi-sponsor": { DEFAULT: ziColors.sponsorBg, foreground: ziColors.sponsorText },
                // 이전 토큰 이름 → 새 값 (기존 화면 코드가 그대로 새 색을 따르도록 유지)
                "zi-primary": ziColors.navy,
                "zi-blue": ziColors.brand,
                "zi-secondary": ziColors.brand,
                "zi-on-surface": ziColors.text,
                "zi-on-surface-variant": ziColors.textSub,
                "zi-outline": ziColors.textMeta,
                "zi-outline-variant": ziColors.line,
                "zi-divider": ziColors.line,
                "zi-surface": ziColors.tint,
                "zi-surface-container-low": ziColors.tint,
                "zi-surface-container": ziColors.line,
                "zi-surface-container-highest": ziColors.line,
            },
            fontFamily: {
                sans: ["var(--font-pretendard)", "var(--font-sans)", "sans-serif"],
                serif: ["var(--font-serif)", "serif"],
                // 제목은 고딕(2026-12). 명조는 로고(brand)와 기본 카드에만
                brand: ["var(--font-serif)", "serif"],
                h1: ["var(--font-pretendard)", "sans-serif"],
                h2: ["var(--font-pretendard)", "sans-serif"],
                h3: ["var(--font-pretendard)", "sans-serif"],
                "body-lg": ["var(--font-pretendard)", "sans-serif"],
                "body-md": ["var(--font-pretendard)", "sans-serif"],
                "ui-label": ["var(--font-pretendard)", "sans-serif"],
                "data-num": ["var(--font-pretendard)", "sans-serif"],
            },
            fontSize: {
                "h1": ["38px", { lineHeight: "1.4", letterSpacing: "-0.03em", fontWeight: "700" }],
                "h2": ["26px", { lineHeight: "1.4", letterSpacing: "-0.02em", fontWeight: "700" }],
                "h3": ["22px", { lineHeight: "1.45", letterSpacing: "-0.02em", fontWeight: "600" }],
                "body-lg": ["18px", { lineHeight: "1.8", letterSpacing: "-0.01em", fontWeight: "400" }],
                "body-md": ["16px", { lineHeight: "1.6", letterSpacing: "0", fontWeight: "400" }],
                "ui-label": ["14px", { lineHeight: "1.2", letterSpacing: "0.02em", fontWeight: "500" }],
                "data-num": ["14px", { lineHeight: "1", letterSpacing: "0", fontWeight: "600" }],
            },
            spacing: {
                "base": "8px",
                "xs": "4px",
                "sm": "12px",
                "md": "24px",
                "lg": "48px",
                "xl": "80px",
                "grid-gutter": "24px",
            },
            maxWidth: {
                "zi-container": "1280px",
            },
            borderRadius: {
                lg: "var(--radius)",
                md: "calc(var(--radius) - 2px)",
                sm: "calc(var(--radius) - 4px)",
                "zi-card": "12px",
                "zi-btn": "6px",
            },
            keyframes: {
                "accordion-down": {
                    from: { height: "0" },
                    to: { height: "var(--radix-accordion-content-height)" },
                },
                "accordion-up": {
                    from: { height: "var(--radix-accordion-content-height)" },
                    to: { height: "0" },
                },
            },
            animation: {
                "accordion-down": "accordion-down 0.2s ease-out",
                "accordion-up": "accordion-up 0.2s ease-out",
            },
        },
    },
    plugins: [require("tailwindcss-animate")],
} satisfies Config;

export default config;
