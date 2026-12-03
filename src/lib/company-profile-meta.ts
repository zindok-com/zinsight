/**
 * 기업 프로필(/companies/[slug]) 검색·공유용 제목·설명 규칙.
 * meta-text.ts 외에 의존성 없이 순수 함수로만 둔다 (비교 스크립트에서 그대로 불러 쓰기 위함).
 *
 * - 제목: "{조직명}({별칭}) 기업 프로필". 지역·핵심키워드는 넣지 않는다.
 *   별칭은 법인 표기(주식회사·(주)·㈜)·띄어쓰기만 다른 것과 조직명을 포함하거나 조직명에 포함되는 것을 빼고 첫 번째 하나.
 *   조직명이 20자를 넘으면 별칭 생략. <title>에는 루트 template이 " | 진사이트"를 붙이고, og:title은 꼬리 없이 같은 문장
 * - 설명: 110자 이내, 문장 경계에서 자름(소개 앞 문장부터). 소개가 없으면 자동 문장(지역을 첫 문장에 넣음)
 */
import { DESCRIPTION_MAX, fitDescription } from './meta-text';

export const PROFILE_TITLE_SUFFIX = '기업 프로필';
/** 조직명이 이 길이를 넘으면 제목에 별칭을 붙이지 않는다 */
export const PROFILE_TITLE_ALIAS_NAME_MAX = 20;

export interface ProfileMetaInput {
    companyName: string;
    aliases?: string[];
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

/** 제목에 붙일 별칭 하나 (없으면 '') */
export function pickTitleAlias(companyName: string, aliases: string[] = []): string {
    const name = clean(companyName);
    if (name.length > PROFILE_TITLE_ALIAS_NAME_MAX) return '';
    const normalize = (s: string) => s.replace(/주식회사|\(주\)|㈜|\s+/g, '').toLowerCase();
    const base = normalize(name);
    const alias = aliases.find((a) => {
        const n = normalize(a);
        return n && n !== base && !base.includes(n) && !n.includes(base);
    });
    return alias ? clean(alias) : '';
}

export function buildProfileTitle(input: Pick<ProfileMetaInput, 'companyName' | 'aliases'>): string {
    const name = clean(input.companyName);
    const alias = pickTitleAlias(name, input.aliases);
    return `${name}${alias ? `(${alias})` : ''} ${PROFILE_TITLE_SUFFIX}`;
}

/** 마지막 글자 받침 여부로 은/는. 한글이 아니면 "은(는)" */
function topicParticle(word: string): string {
    const code = word.trim().slice(-1).charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 ? '은' : '는';
    return '은(는)';
}

/** 자동 문장 속 조직 종류 명사: 대학은 "교육기관", 교육·공공기관·협회·재단은 "기관", 그 밖은 "기업" */
function entityNoun(entityType?: string | null): string {
    const t = clean(entityType);
    if (t.includes('대학')) return '교육기관';
    if (/교육|공공|기관|협회|재단|정부|지자체/.test(t)) return '기관';
    return '기업';
}

/** 소개가 없을 때: "{조직명}은 {지역}의 {핵심키워드} 기업입니다. 주요 제품: A·B" (110자를 넘지 않게 제품 수를 줄임) */
export function buildAutoDescription(input: ProfileMetaInput, max = DESCRIPTION_MAX): string {
    const name = clean(input.companyName);
    const region = shortRegionName(input.regionName);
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
