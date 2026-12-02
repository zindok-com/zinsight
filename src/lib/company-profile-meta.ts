/**
 * 기업 프로필(/companies/[slug]) 검색·공유용 제목·설명 규칙.
 * meta-text.ts 외에 의존성 없이 순수 함수로만 둔다 (비교 스크립트에서 그대로 불러 쓰기 위함).
 *
 * - 제목: "{조직명} · {지역 짧은 이름} 기업 프로필". "{조직명} · {지역 짧은 이름} {핵심키워드} 기업 프로필"이
 *   30자 이하면 그쪽. 별칭 제외. 지역이 없으면 "{조직명} 기업 프로필"
 *   글자 수에는 루트 template이 붙이는 " | 진사이트"를 넣지 않는다. og:title도 같은 제목(꼬리 없음)
 * - 설명: 80~110자, 문장 경계에서 자름(소개 앞 문장부터). 소개가 없으면 자동 문장
 */
import { DESCRIPTION_MAX, fitDescription } from './meta-text';

export const PROFILE_TITLE_SUFFIX = '기업 프로필';
export const PROFILE_TITLE_MAX = 30;

export interface ProfileMetaInput {
    companyName: string;
    regionName?: string | null;
    entityType?: string | null;
    businessSummary?: string | null;
    technology?: string[];
    products?: string[];
}

const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

/** 지역 짧은 이름: "안양시" → "안양", "서울특별시" → "서울". 줄이면 한 글자가 되는 이름은 그대로 */
export function shortRegionName(name: string | null | undefined): string {
    const n = clean(name);
    const short = n.replace(/(특별자치시|특별자치도|광역시|특별시|시|군|구)$/, '');
    return short.length >= 2 ? short : n;
}

/** 대표 핵심키워드: 기술 첫 번째, 없으면 제품 첫 번째 */
export function pickCoreKeyword(input: Pick<ProfileMetaInput, 'technology' | 'products'>): string {
    return clean(input.technology?.find((t) => clean(t))) || clean(input.products?.find((p) => clean(p)));
}

export function buildProfileTitle(input: ProfileMetaInput): string {
    const name = clean(input.companyName);
    const region = shortRegionName(input.regionName);
    if (!region) return `${name} ${PROFILE_TITLE_SUFFIX}`;
    const keyword = pickCoreKeyword(input);
    const base = `${name} · ${region} ${PROFILE_TITLE_SUFFIX}`;
    if (!keyword) return base;
    const long = `${name} · ${region} ${keyword} ${PROFILE_TITLE_SUFFIX}`;
    return long.length <= PROFILE_TITLE_MAX ? long : base;
}

/** 마지막 글자 받침 여부로 은/는. 한글이 아니면 "은(는)" */
function topicParticle(word: string): string {
    const code = word.trim().slice(-1).charCodeAt(0);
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

/** 소개가 없을 때: "{조직명}은 {지역}의 {핵심키워드} 기업입니다. 주요 제품: A·B" (110자를 넘지 않게 제품 수를 줄임) */
export function buildAutoDescription(input: ProfileMetaInput, max = DESCRIPTION_MAX): string {
    const name = clean(input.companyName);
    const region = clean(input.regionName);
    const keyword = pickCoreKeyword(input);
    const predicate = `${[region ? `${region}의` : '', keyword].filter(Boolean).join(' ')} ${entityNoun(input.entityType)}입니다.`.trim();
    const first = `${name}${topicParticle(name)} ${predicate}`;

    const products = (input.products ?? []).map(clean).filter((p) => p && p !== keyword);
    for (let n = Math.min(2, products.length); n > 0; n--) {
        const withProducts = `${first} 주요 제품: ${products.slice(0, n).join('·')}`;
        if (withProducts.length <= max) return withProducts;
    }
    return first.length <= max ? first : fitDescription([first], { max });
}

export function buildProfileDescription(input: ProfileMetaInput): string {
    return fitDescription([input.businessSummary]) || buildAutoDescription(input);
}
