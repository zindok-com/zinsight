'use client';

import { useState } from 'react';

export interface SectionItem<K extends string> {
    key: K;
    label: string;
    count?: number;
}

/** 편집 화면 안의 섹션 선택. 새로고침해도 유지되도록 주소의 ?section=에 적는다 */
export function useSection<K extends string>(items: ReadonlyArray<SectionItem<K>>, initial: string | undefined) {
    const [section, setSection] = useState<K>(() => items.find((i) => i.key === initial)?.key ?? items[0].key);
    const select = (key: K) => {
        setSection(key);
        window.history.replaceState(null, '', key === items[0].key ? window.location.pathname : `?section=${key}`);
    };
    return [section, select] as const;
}

export function SectionTabs<K extends string>({
    items,
    value,
    onChange,
    label,
}: {
    items: ReadonlyArray<SectionItem<K>>;
    value: K;
    onChange: (key: K) => void;
    label: string;
}) {
    return (
        <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
            {items.map((item) => (
                <button
                    key={item.key}
                    type="button"
                    aria-pressed={value === item.key}
                    onClick={() => onChange(item.key)}
                    className={`h-9 rounded-full border px-3.5 text-sm font-medium ${
                        value === item.key ? 'border-slate-900 bg-slate-900 text-white' : 'bg-card text-muted-foreground hover:text-foreground'
                    }`}
                >
                    {item.label}
                    {item.count !== undefined && <span className="ml-1 tabular-nums opacity-70">{item.count}</span>}
                </button>
            ))}
        </div>
    );
}
