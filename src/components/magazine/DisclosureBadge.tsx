import { disclosureLabel } from '@/config/site';
import { cn } from '@/lib/utils';

/** 기사 제목 위 표시 (광고·협찬·협력 기관·운영사 참여·고객사). 표시가 없는 기사는 아무것도 그리지 않는다 */
export function DisclosureBadge({ value, className }: { value?: string | null; className?: string }) {
    const label = disclosureLabel(value);
    if (!label) return null;
    return (
        <span className={cn('block w-fit rounded bg-zi-sponsor px-1.5 py-0.5 text-[11px] font-bold leading-normal text-zi-sponsor-foreground break-keep', className)}>
            {label}
        </span>
    );
}
