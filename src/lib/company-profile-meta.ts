/**
 * 기업 프로필(/companies/[slug]) 검색·공유용 메타 문구 규칙.
 * 외부 의존성 없이 순수 함수로만 둔다 (비교 스크립트에서 그대로 불러 쓰기 위함).
 *
 * - 제목: 기본 "{조직명} 기업 프로필". "{조직명}: {지역} {핵심키워드} 기업 프로필"이 30자 이하면 그쪽을 쓴다 (별칭 제외)
 *   글자 수에는 루트 template이 붙이는 " | 진사이트"를 넣지 않는다
 * - 설명: 100자 이내, 문장 경계에서 자름. 소개가 없으면 자동 문장
 * - keywords: 중복 제거, 최대 5개
 * - OG/트위터: 제목 "{조직명} 기업 프로필", 설명 80자 이내
 */

export const PROFILE_TITLE_SUFFIX = '기업 프로필';
export const PROFILE_TITLE_MAX = 30;
export const PROFILE_DESCRIPTION_MAX = 100;
export const PROFILE_SOCIAL_DESCRIPTION_MAX = 80;
export const PROFILE_KEYWORDS_MAX = 5;

export interface ProfileMetaInput {
    companyName: string;
    regionName?: string | null;
    entityType?: string | null;
    businessSummary?: string | null;
    technology?: string[];
    products?: string[];
}

const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

/** 대표 핵심키워드: 기술 첫 번째, 없으면 제품 첫 번째 */
export function pickCoreKeyword(input: Pick<ProfileMetaInput, 'technology' | 'products'>): string {
    return clean(input.technology?.find((t) => clean(t))) || clean(input.products?.find((p) => clean(p)));
}

export function buildProfileTitle(input: ProfileMetaInput): string {
    const name = clean(input.companyName);
    const base = `${name} ${PROFILE_TITLE_SUFFIX}`;
    const qualifier = [clean(input.regionName), pickCoreKeyword(input)].filter(Boolean).join(' ');
    if (!qualifier) return base;
    const long = `${name}: ${qualifier} ${PROFILE_TITLE_SUFFIX}`;
    return long.length <= PROFILE_TITLE_MAX ? long : base;
}

export function buildProfileSocialTitle(input: Pick<ProfileMetaInput, 'companyName'>): string {
    return `${clean(input.companyName)} ${PROFILE_TITLE_SUFFIX}`;
}

/** 문장 단위로 나눈다 (마침표·물음표·느낌표 뒤 공백, 줄바꿈). 숫자 사이 마침표(3.5)는 나누지 않음 */
export function splitSentences(text: string): string[] {
    return text
        .split(/\r?\n+/)
        .flatMap((line) => line.split(/(?<=[.!?。])\s+/))
        .map(clean)
        .filter(Boolean);
}

/**
 * 문장 경계에서 max자 이내로 자른다. 앞 문장부터 이어 붙이고, 넘치는 문장은 넣지 않는다.
 * 첫 문장만으로 max를 넘으면 그 안의 마지막 쉼표·공백 앞에서 자르고 "…"를 붙인다 (단어 중간에서 끊지 않음).
 */
export function truncateAtSentence(text: string, max: number): string {
    const sentences = splitSentences(text);
    let out = '';
    for (const s of sentences) {
        const next = out ? `${out} ${s}` : s;
        if (next.length > max) break;
        out = next;
    }
    if (out) return out;

    const first = sentences[0] ?? '';
    if (!first) return '';
    const room = first.slice(0, max - 1); // "…" 자리
    const cut = Math.max(room.lastIndexOf(', '), room.lastIndexOf(' '));
    const head = (cut > max * 0.5 ? room.slice(0, cut) : room).replace(/[,\s·]+$/, '');
    return `${head}…`;
}

/** 마지막 글자 받침 여부로 은/는. 한글이 아니면 "은(는)" */
function topicParticle(word: string): string {
    const last = word.trim().slice(-1);
    const code = last.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 ? '은' : '는';
    return '은(는)';
}

/** 자동 문장 속 조직 종류 명사 */
function entityNoun(entityType?: string | null): string {
    const t = clean(entityType);
    if (!t || t === '스타트업' || t === '기업') return '기업';
    if (t.includes('대학') || t.includes('교육')) return '교육기관';
    if (t.includes('협회') || t.includes('재단')) return '기관';
    return t;
}

/** 소개가 없을 때: "{조직명}은 {지역}의 {핵심키워드} 기업입니다. 주요 제품: A·B" */
export function buildAutoDescription(input: ProfileMetaInput, max = PROFILE_DESCRIPTION_MAX): string {
    const name = clean(input.companyName);
    const region = clean(input.regionName);
    const keyword = pickCoreKeyword(input);
    const subject = `${name}${topicParticle(name)}`;
    const predicate = `${[region ? `${region}의` : '', keyword].filter(Boolean).join(' ')} ${entityNoun(input.entityType)}입니다.`.trim();
    const first = `${subject} ${predicate}`;

    const products = (input.products ?? []).map(clean).filter((p) => p && p !== keyword);
    for (let n = Math.min(2, products.length); n > 0; n--) {
        const withProducts = `${first} 주요 제품: ${products.slice(0, n).join('·')}`;
        if (withProducts.length <= max) return withProducts;
    }
    return first.length <= max ? first : truncateAtSentence(first, max);
}

export function buildProfileDescription(input: ProfileMetaInput, max = PROFILE_DESCRIPTION_MAX): string {
    const summary = clean(input.businessSummary) ? (input.businessSummary as string) : '';
    if (summary) {
        const cut = truncateAtSentence(summary, max);
        if (cut) return cut;
    }
    return buildAutoDescription(input, max);
}

/** keywords meta: 조직명 → 지역 → 기술 → 제품 순, 중복 제거 후 최대 5개 */
export function buildProfileKeywords(input: ProfileMetaInput): string[] {
    const out: string[] = [];
    const candidates = [input.companyName, input.regionName, ...(input.technology ?? []), ...(input.products ?? [])];
    for (const c of candidates) {
        const v = clean(c);
        if (v && !out.some((o) => o.toLowerCase() === v.toLowerCase())) out.push(v);
        if (out.length >= PROFILE_KEYWORDS_MAX) break;
    }
    return out;
}
