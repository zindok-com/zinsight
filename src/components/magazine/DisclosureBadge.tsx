import { disclosureLabel, isPaidDisclosure, toDisclosure } from '@/config/site';
import { cn } from '@/lib/utils';

function Badge({ label, className }: { label: string; className?: string }) {
    return (
        <span className={cn('block w-fit rounded bg-zi-sponsor px-1.5 py-0.5 text-[11px] font-bold leading-normal text-zi-sponsor-foreground break-keep', className)}>
            {label}
        </span>
    );
}

/** 목록 카드의 제목 위 표시. 대가를 받은 기사(광고·협찬)만 보이고 나머지는 기사 본문에서 알린다 */
export function DisclosureBadge({ value, className }: { value?: string | null; className?: string }) {
    const label = disclosureLabel(value);
    if (!label || !isPaidDisclosure(value)) return null;
    return <Badge label={label} className={className} />;
}

/** 기사 본문의 제목 위 표시 (모든 종류). 진독과의 관계(운영사 참여·고객사)는 배지 대신 안내 문장 */
export function DisclosureNotice({ value, className }: { value?: string | null; className?: string }) {
    const label = disclosureLabel(value);
    if (!label) return null;
    if (['operator', 'client'].includes(toDisclosure(value))) {
        return <p className={cn('text-[13px] leading-relaxed text-zi-text-meta break-keep [text-wrap:balance]', className)}>{label}</p>;
    }
    return <Badge label={label} className={className} />;
}
