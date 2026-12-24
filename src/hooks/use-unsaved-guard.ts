'use client';

import { useEffect } from 'react';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { useProgressRouter } from '@/components/admin/NavProgress';

/**
 * 저장하지 않은 변경이 있을 때(dirty) 화면을 떠나기 전에 확인한다.
 * 새로고침·창 닫기는 브라우저 확인창, 관리자 안의 링크 이동은 확인 대화상자. (브라우저 뒤로 가기는 막지 못함)
 */
export function useUnsavedGuard(dirty: boolean) {
    const confirm = useConfirm();
    const router = useProgressRouter();

    useEffect(() => {
        if (!dirty) return;
        const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
        // window 캡처 단계: 진행 막대(document 캡처)와 next/link보다 먼저 받는다
        const onClick = async (event: MouseEvent) => {
            if (event.defaultPrevented || event.button !== 0) return;
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            const anchor = (event.target as Element | null)?.closest?.('a');
            if (!anchor?.href || anchor.hasAttribute('download') || (anchor.target && anchor.target !== '_self')) return;
            const next = new URL(anchor.href);
            if (next.origin !== window.location.origin || next.pathname === window.location.pathname) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            const leave = await confirm({
                title: '저장하지 않은 변경사항',
                description: '저장하지 않은 변경사항이 있습니다. 저장하지 않고 이동하면 사라집니다.',
                confirmText: '저장하지 않고 이동',
                cancelText: '계속 편집',
                variant: 'destructive',
            });
            if (leave) router.push(next.pathname + next.search + next.hash);
        };
        window.addEventListener('beforeunload', onBeforeUnload);
        window.addEventListener('click', onClick, true);
        return () => {
            window.removeEventListener('beforeunload', onBeforeUnload);
            window.removeEventListener('click', onClick, true);
        };
    }, [dirty, confirm, router]);
}
