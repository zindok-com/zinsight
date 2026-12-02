/**
 * 검색·공유용 설명(description) 문구 공통 규칙. 외부 의존성 없는 순수 함수 (비교 스크립트에서도 그대로 씀).
 * - 80~110자, 문장 경계에서 자른다 (문장 중간에서 끊지 않음)
 * - 앞 출처(예: 요약 → 리드 → 본문)부터 문장을 이어 붙이고, 80자에 못 미치면 다음 출처 문장을 더한다
 * - 첫 문장 하나가 110자를 넘을 때만 단어 경계에서 자르고 "…"를 붙인다
 */

export const DESCRIPTION_MIN = 80;
export const DESCRIPTION_MAX = 110;

const squash = (s: string) => s.replace(/\s+/g, ' ').trim();

/** 기사 본문 표기(**강조**, **{밑줄}**, [글](주소), 줄머리 기호)를 걷어 낸 평문 */
export function stripInlineMarkup(text: string | null | undefined): string {
    if (!text) return '';
    return text
        .split(/\r?\n/)
        .map((line) =>
            line
                .replace(/^\s*(#{1,6}|[-*•>]|\d+[.)])\s+/, '')
                .replace(/^\s*(-{3,}|\*{3,}|_{3,})\s*$/, '')
                .replace(/\*\*\{(.*?)\}\*\*/g, '$1')
                .replace(/\*\*(.*?)\*\*/g, '$1')
                .replace(/\[(.*?)\]\((.*?)\)/g, '$1')
        )
        .join('\n');
}

/** 문장 단위로 나눈다 (마침표·물음표·느낌표 뒤 공백, 줄바꿈). 숫자 사이 마침표(3.5)는 나누지 않음 */
export function splitSentences(text: string | null | undefined): string[] {
    if (!text) return [];
    return text
        .split(/\r?\n+/)
        .flatMap((line) => line.split(/(?<=[.!?。])\s+/))
        .map(squash)
        .filter(Boolean);
}

/** 한 문장이 max를 넘을 때: 마지막 쉼표·공백 앞에서 자르고 "…" */
function cutLongSentence(sentence: string, max: number): string {
    const room = sentence.slice(0, max - 1);
    const cut = Math.max(room.lastIndexOf(', '), room.lastIndexOf(' '));
    const head = (cut > max * 0.5 ? room.slice(0, cut) : room).replace(/[,\s·]+$/, '');
    return `${head}…`;
}

/**
 * 기사 설명 출처 순서: 부제(요약 summary) → 리드 → 본문.
 * 구조화 본문(JSON: lead·bodies·closing)과 옛 평문 본문을 모두 받는다
 */
export function articleDescriptionSources(summary: string | null | undefined, content: string | null | undefined): string[] {
    const body = (content ?? '').trim();
    if (body.startsWith('{')) {
        try {
            const parsed = JSON.parse(body) as { lead?: string; bodies?: Array<{ content?: string }> };
            const bodies = (parsed.bodies ?? []).map((b) => b?.content ?? '').join('\n');
            return [summary ?? '', parsed.lead ?? '', bodies];
        } catch {
            return [summary ?? ''];
        }
    }
    return [summary ?? '', body];
}

export function fitDescription(
    sources: Array<string | null | undefined>,
    { min = DESCRIPTION_MIN, max = DESCRIPTION_MAX }: { min?: number; max?: number } = {}
): string {
    const lists = sources.map((s) => splitSentences(stripInlineMarkup(s))).filter((l) => l.length > 0);
    if (lists.length === 0) return '';

    let out = '';
    for (const sentences of lists) {
        for (const s of sentences) {
            if (out.includes(s)) continue; // 요약과 리드가 같은 문장일 때 반복하지 않음
            const next = out ? `${out} ${s}` : s;
            if (next.length > max) break;
            out = next;
        }
        if (out.length >= min) return out;
    }
    return out || cutLongSentence(lists[0][0], max);
}
