// 진사이트 카드(/companies/[slug]/links) 디자인 테마. 서버·관리자 화면에서 함께 사용.
// 기업 색은 그대로 쓰되, 글자가 읽히지 않는 조합은 여기서 글자색이나 밝기를 자동으로 맞춘다.

export const CARD_THEMES = ['default', 'night', 'block', 'timeline'] as const;
export type CardThemeId = (typeof CARD_THEMES)[number];

export const CARD_THEME_INFO: Record<CardThemeId, { label: string; description: string; color: string; colorSub: string }> = {
    default: { label: '기본', description: '흰색·파랑, 진사이트 기본 디자인', color: '#1C398E', colorSub: '#1C398E' },
    night: { label: '관제 화면', description: '어두운 바탕, 최신 기사 사진을 크게 (기술·제조)', color: '#18113E', colorSub: '#15ACE1' },
    block: { label: '컬러 블록', description: '대표색을 넓게, 사진을 크게 (뷰티·소비재)', color: '#00A74A', colorSub: '#118142' },
    timeline: { label: '타임라인', description: '선 위에 링크를 순서대로 (서비스·스타트업)', color: '#FF835F', colorSub: '#D57DE8' },
};

export interface CardThemeSettings {
    theme: CardThemeId;
    color: string | null;
    colorSub: string | null;
    logoUrl: string | null;
    /** 연락처 접수 버튼 문구. 비우면 DEFAULT_LEAD_LABEL. 테마와 상관없이 모든 카드에 적용 */
    leadLabel: string | null;
}

export const DEFAULT_LEAD_LABEL = '연락처 남기기';
export const LEAD_LABEL_MAX = 20;

/** 버튼 문구 정리: 공백 정돈, 길이 제한. 비었거나 기본 문구면 null */
export function normalizeLeadLabel(v: unknown): string | null {
    const text = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, LEAD_LABEL_MAX).trim() : '';
    return text && text !== DEFAULT_LEAD_LABEL ? text : null;
}

type Rgb = [number, number, number];
const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];

export function toCardTheme(v: unknown): CardThemeId {
    return (CARD_THEMES as readonly unknown[]).includes(v) ? (v as CardThemeId) : 'default';
}

/** '#1A2B3C' 형식으로 정리. 형식이 아니면 null */
export function normalizeHex(v: unknown): string | null {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(v ?? '').trim());
    return m ? `#${m[1].toUpperCase()}` : null;
}

const parse = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const css = (c: Rgb) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const mix = (a: Rgb, b: Rgb, t: number): Rgb => a.map((v, i) => v + (b[i] - v) * t) as Rgb;

function luminance(c: Rgb): number {
    const [r, g, b] = c.map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: Rgb, b: Rgb): number {
    const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
}

/** against와의 명암비가 min 이상이 될 때까지 toward(흰색·검정) 쪽으로 조금씩 옮긴다 */
function adjust(c: Rgb, against: Rgb, toward: Rgb, min: number): Rgb {
    for (let t = 0; t < 1; t += 0.04) {
        const next = mix(c, toward, t);
        if (contrast(next, against) >= min) return next;
    }
    return toward;
}

const readableOn = (bg: Rgb): Rgb => (contrast(WHITE, bg) >= contrast(BLACK, bg) ? WHITE : BLACK);

/** 테마 CSS 변수. 색을 비워 두면 테마 기본색을 쓴다. 대표색만 정하면 보조색은 대표색에서 만든다 */
export function cardThemeVars(settings: Pick<CardThemeSettings, 'theme' | 'color' | 'colorSub'>): Record<string, string> {
    const info = CARD_THEME_INFO[settings.theme];
    const main = parse(normalizeHex(settings.color) ?? info.color);
    const subHex = normalizeHex(settings.colorSub);
    const sub = subHex ? parse(subHex) : normalizeHex(settings.color) ? null : parse(info.colorSub);

    if (settings.theme === 'night') {
        const head = adjust(main, WHITE, BLACK, 12);
        const surface = mix(head, WHITE, 0.09);
        const accent = adjust(sub ?? main, surface, WHITE, 4.5);
        return {
            '--card-bg': css(mix(head, BLACK, 0.25)),
            '--card-head': css(head),
            '--card-head-end': css(adjust(mix(head, accent, 0.4), WHITE, BLACK, 7)),
            '--card-surface': css(surface),
            '--card-accent': css(accent),
            '--card-on-accent': css(readableOn(accent)),
        };
    }
    if (settings.theme === 'block') {
        // 머리 영역 글자는 19px 굵은 글씨라 3:1이면 흰색을 쓴다
        const soft = mix(main, WHITE, 0.89);
        const strong = adjust(sub ?? main, soft, BLACK, 4.6);
        return {
            '--card-main': css(main),
            '--card-on-main': css(contrast(WHITE, main) >= 3 ? WHITE : BLACK),
            '--card-strong': css(strong),
            '--card-soft': css(soft),
        };
    }
    if (settings.theme === 'timeline') {
        const end = sub ?? main;
        const worst = (c: Rgb) => Math.min(contrast(c, main), contrast(c, end));
        const on = worst(WHITE) >= worst(BLACK) ? WHITE : BLACK;
        // 두 색의 밝기 차가 커서 어느 글자색도 안 읽히면 버튼은 대표색 한 가지로
        const solid = worst(on) < 4.5;
        return {
            '--card-from': css(main),
            '--card-to': css(end),
            '--card-cta-to': css(solid ? main : end),
            '--card-on-cta': css(solid ? readableOn(main) : on),
        };
    }
    return {};
}

/** 타임라인 점 색: 위에서 아래로 대표색 → 보조색 */
export function timelineNodeColor(vars: Record<string, string>, index: number, count: number): string {
    return css(mix(parse(vars['--card-from']), parse(vars['--card-to']), count > 1 ? index / (count - 1) : 0));
}
