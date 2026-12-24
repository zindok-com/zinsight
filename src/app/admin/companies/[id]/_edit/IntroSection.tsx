'use client';

import { useRef, useState } from 'react';
import { ChevronDown, FolderOpen, List, MoveVertical, Sparkles, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { StorageImageSelectorModal } from '@/components/admin/storage/StorageImageSelectorModal';
import type { SectionProps } from './org-form';

/** 소개 글·키워드·실적·소개 영상 */
export function IntroSection({ form, patch }: SectionProps) {
    const { businessSummary, keyReferences } = form;
    const setBusinessSummary = (businessSummary: string) => patch({ businessSummary });
    const setKeyReferences = (keyReferences: string) => patch({ keyReferences });
    // 보관함 선택 모달: 어느 칸에 넣을지
    const [libraryTarget, setLibraryTarget] = useState<'video' | 'poster' | null>(null);

    // 에디터 Ref
    const summaryTextareaRef = useRef<HTMLTextAreaElement>(null);
    const referencesTextareaRef = useRef<HTMLTextAreaElement>(null);

    // 글머리 기호(•) 삽입 핸들러 (회사소개 및 최근현황)
    const handleInsertBulletToSummary = () => {
        const textarea = summaryTextareaRef.current;
        if (!textarea) {
            setBusinessSummary(businessSummary ? `${businessSummary}\n• ` : '• ');
            return;
        }

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = businessSummary;

        if (start !== end) {
            // 텍스트 블록 선택 시: 선택된 각 줄 앞에 글머리 기호 부착
            const before = text.substring(0, start);
            const selection = text.substring(start, end);
            const after = text.substring(end);

            const bulletedSelection = selection
                .split('\n')
                .map(line => (/^[•\-\*▪]\s*/.test(line.trim()) ? line : `• ${line}`))
                .join('\n');

            const newText = before + bulletedSelection + after;
            setBusinessSummary(newText);

            setTimeout(() => {
                textarea.focus();
                textarea.setSelectionRange(start, start + bulletedSelection.length);
            }, 0);
            return;
        }

        // 단일 커서 위치에 삽입
        const isStartOfLine = start === 0 || text[start - 1] === '\n';
        const insertStr = isStartOfLine ? '• ' : '\n• ';

        const newText = text.substring(0, start) + insertStr + text.substring(end);
        setBusinessSummary(newText);

        const newCursorPos = start + insertStr.length;
        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(newCursorPos, newCursorPos);
        }, 0);
    };

    // Enter 키 스마트 글머리 기호 자동 연속 핸들러
    const handleSummaryKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            const textarea = e.currentTarget;
            const cursorPos = textarea.selectionStart;
            const text = businessSummary;

            // 현재 커서가 속한 줄 탐색
            const lineStart = text.lastIndexOf('\n', cursorPos - 1) + 1;
            const nextNewline = text.indexOf('\n', cursorPos);
            const lineEnd = nextNewline === -1 ? text.length : nextNewline;
            const currentLine = text.substring(lineStart, lineEnd);

            const bulletMatch = currentLine.match(/^[•\-\*▪]\s*/);
            if (bulletMatch) {
                e.preventDefault();
                const contentAfterBullet = currentLine.substring(bulletMatch[0].length).trim();

                if (contentAfterBullet === '') {
                    // 빈 글머리 기호에서 Enter -> 기호 삭제 후 리스트 종료
                    const newText = text.substring(0, lineStart) + text.substring(cursorPos);
                    setBusinessSummary(newText);
                    setTimeout(() => {
                        textarea.focus();
                        textarea.setSelectionRange(lineStart, lineStart);
                    }, 0);
                } else {
                    // 항목 작성 후 Enter -> 다음 줄에 자동으로 글머리 기호(• ) 삽입
                    const insertStr = '\n• ';
                    const newText = text.substring(0, cursorPos) + insertStr + text.substring(cursorPos);
                    setBusinessSummary(newText);
                    const nextCursor = cursorPos + insertStr.length;
                    setTimeout(() => {
                        textarea.focus();
                        textarea.setSelectionRange(nextCursor, nextCursor);
                    }, 0);
                }
            }
        }
    };

    // 단락 간격 및 구분선 삽입 핸들러 (회사소개 및 최근현황)
    const handleInsertSpacingToSummary = (type: 'narrow' | 'medium' | 'large' | 'divider') => {
        const textarea = summaryTextareaRef.current;
        let insertStr = '';
        if (type === 'narrow') insertStr = '\n[여백:좁게]\n';
        else if (type === 'medium') insertStr = '\n\n';
        else if (type === 'large') insertStr = '\n\n\n';
        else if (type === 'divider') insertStr = '\n\n---\n\n';

        if (!textarea) {
            setBusinessSummary(businessSummary ? `${businessSummary}${insertStr}` : insertStr);
            return;
        }

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = businessSummary;

        const newText = text.substring(0, start) + insertStr + text.substring(end);
        setBusinessSummary(newText);

        const newCursorPos = start + insertStr.length;
        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(newCursorPos, newCursorPos);
        }, 0);
    };

    // 주요 실적/레퍼런스 글머리 기호 삽입 핸들러
    const handleInsertBulletToReferences = () => {
        const textarea = referencesTextareaRef.current;
        if (!textarea) {
            setKeyReferences(keyReferences ? `${keyReferences}\n• ` : '• ');
            return;
        }

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = keyReferences;

        const isStartOfLine = start === 0 || text[start - 1] === '\n';
        const insertStr = isStartOfLine ? '• ' : '\n• ';

        const newText = text.substring(0, start) + insertStr + text.substring(end);
        setKeyReferences(newText);

        const newCursorPos = start + insertStr.length;
        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(newCursorPos, newCursorPos);
        }, 0);
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader className="pb-4">
                    <CardTitle className="text-base flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-purple-600" />
                        사업 소개 및 키워드
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                            <Label htmlFor="org-tagline" className="text-xs font-semibold">한 줄 소개 (목록 표시용)</Label>
                            <span className={`text-[11px] tabular-nums ${form.tagline.length > 40 ? 'text-amber-600 font-semibold' : 'text-muted-foreground'}`}>
                                {form.tagline.length}/40
                            </span>
                        </div>
                        <Input
                            id="org-tagline"
                            value={form.tagline}
                            maxLength={60}
                            onChange={e => patch({ tagline: e.target.value })}
                            placeholder="비우면 회사소개 첫 문장에서 조직명을 뺀 문구를 사용합니다"
                            className="h-9"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                            <Label className="text-xs font-semibold">회사소개 및 최근현황 (Business Summary & Status)</Label>
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleInsertBulletToSummary}
                                    className="h-6 px-2 text-[11px] font-medium text-slate-700 hover:text-purple-700 hover:border-purple-300 border-slate-300 flex items-center gap-1 shadow-2xs"
                                    title="글머리 기호(•)를 삽입합니다"
                                >
                                    <List className="h-3 w-3 text-purple-600" />
                                    <span>글머리 기호</span>
                                </Button>

                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="h-6 px-2 text-[11px] font-medium text-slate-700 hover:text-purple-700 hover:border-purple-300 border-slate-300 flex items-center gap-1 shadow-2xs"
                                        >
                                            <MoveVertical className="h-3 w-3 text-slate-500" />
                                            <span>단락 간격 조절</span>
                                            <ChevronDown className="h-2.5 w-2.5 text-slate-400" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-48 bg-white shadow-lg">
                                        <DropdownMenuItem
                                            onClick={() => handleInsertSpacingToSummary('narrow')}
                                            className="text-xs cursor-pointer gap-2"
                                        >
                                            <span className="font-bold text-purple-600">·</span>
                                            <span>미세 간격 (5px)</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onClick={() => handleInsertSpacingToSummary('medium')}
                                            className="text-xs cursor-pointer gap-2"
                                        >
                                            <span className="font-bold text-purple-600">↕</span>
                                            <span>중간 간격 (Enter 2회)</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onClick={() => handleInsertSpacingToSummary('large')}
                                            className="text-xs cursor-pointer gap-2"
                                        >
                                            <span className="font-bold text-purple-600">⇕</span>
                                            <span>넓은 간격 (Enter 3회)</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onClick={() => handleInsertSpacingToSummary('divider')}
                                            className="text-xs cursor-pointer gap-2"
                                        >
                                            <span className="font-bold text-slate-400">―</span>
                                            <span>구분선 삽입 (---)</span>
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>

                                <span className="text-[10px] text-muted-foreground hidden sm:inline">기본 10px | 미세 간격 및 Enter 횟수로 조율</span>
                            </div>
                        </div>
                        <Textarea
                            ref={summaryTextareaRef}
                            value={form.businessSummary}
                            onChange={e => patch({ businessSummary: e.target.value })}
                            onKeyDown={handleSummaryKeyDown}
                            placeholder="조직의 설립 목적, 주요 사업 내용, 최근 현황 및 제공 가치를 상세히 서술하세요.&#10;• '글머리 기호' 버튼으로 불릿 목록을 작성할 수 있습니다.&#10;• 기본 단락 간격: 10px (줄바꿈 1회)&#10;• '단락 간격 조절' 메뉴(미세 5px, 중간, 넓음) 또는 Enter 줄바꿈 횟수로 단락 사이 길이를 세부적으로 조율할 수 있습니다."
                            rows={9}
                            className="text-sm leading-relaxed min-h-[170px] whitespace-pre-wrap font-sans"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">핵심 제품/서비스</Label>
                            <Input
                                value={form.kwProducts}
                                onChange={e => patch({ kwProducts: e.target.value })}
                                placeholder="LED, 조명 솔루션 (쉼표 구분)"
                                className="h-8 text-xs"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">핵심 기술</Label>
                            <Input
                                value={form.kwTechnology}
                                onChange={e => patch({ kwTechnology: e.target.value })}
                                placeholder="AI, IoT (쉼표 구분)"
                                className="h-8 text-xs"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">타겟 시장</Label>
                            <Input
                                value={form.kwTargetMarket}
                                onChange={e => patch({ kwTargetMarket: e.target.value })}
                                placeholder="스마트시티, B2B (쉼표 구분)"
                                className="h-8 text-xs"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">검색용 별칭 (Aliases)</Label>
                            <Input
                                value={form.aliases}
                                onChange={e => patch({ aliases: e.target.value })}
                                placeholder="안양진흥원, APA, 진흥원 (쉼표로 구분)"
                                className="h-8 text-xs"
                            />
                            <p className="text-[10px] text-muted-foreground">쉼표(,)로 구분. 뉴스 크롤링 시 일치 검사에 활용됩니다.</p>
                        </div>
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <Label className="text-xs font-semibold">주요 실적 / 레퍼런스</Label>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleInsertBulletToReferences}
                                    className="h-5 px-1.5 text-[10px] text-slate-500 hover:text-purple-600 flex items-center gap-1"
                                >
                                    <List className="h-2.5 w-2.5 text-purple-600" />
                                    <span>기호 삽입</span>
                                </Button>
                            </div>
                            <Textarea
                                ref={referencesTextareaRef}
                                value={form.keyReferences}
                                onChange={e => patch({ keyReferences: e.target.value })}
                                placeholder="2024 유망중소기업 선정&#10;2023 글로벌 강소기업 지정&#10;(한 줄에 한 항목씩 입력)"
                                rows={3}
                                className="text-xs min-h-[68px]"
                            />
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="pb-4">
                    <CardTitle className="text-base flex items-center gap-2">
                        <Video className="h-4 w-4 text-blue-600" />
                        소개 영상
                    </CardTitle>
                    <CardDescription>프로필과 진사이트 카드에 함께 나옵니다. 비워 두면 영상 블록이 표시되지 않습니다.</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="org-video-url" className="text-xs font-semibold">소개 영상 URL</Label>
                        <div className="flex gap-1.5">
                            <Input
                                id="org-video-url"
                                value={form.videoUrl}
                                onChange={e => patch({ videoUrl: e.target.value })}
                                placeholder="https://...mp4 또는 유튜브 주소"
                                className="h-9"
                            />
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setLibraryTarget('video')}
                                className="h-9 shrink-0 gap-1 px-2.5 text-xs"
                                aria-label="소개 영상 보관함에서 선택"
                            >
                                <FolderOpen className="h-3.5 w-3.5" />
                                보관함
                            </Button>
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="org-video-poster" className="text-xs font-semibold">영상 포스터 이미지 URL</Label>
                        <div className="flex gap-1.5">
                            <Input
                                id="org-video-poster"
                                value={form.videoPosterUrl}
                                onChange={e => patch({ videoPosterUrl: e.target.value })}
                                placeholder="https://... (유튜브는 비워 두면 자동 썸네일)"
                                className="h-9"
                            />
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setLibraryTarget('poster')}
                                className="h-9 shrink-0 gap-1 px-2.5 text-xs"
                                aria-label="영상 포스터 보관함에서 선택"
                            >
                                <FolderOpen className="h-3.5 w-3.5" />
                                보관함
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <StorageImageSelectorModal
                isOpen={libraryTarget !== null}
                accept={libraryTarget === 'poster' ? 'image' : 'video'}
                onClose={() => setLibraryTarget(null)}
                onSelect={(url) => {
                    if (libraryTarget === 'video') patch({ videoUrl: url });
                    else if (libraryTarget === 'poster') patch({ videoPosterUrl: url });
                }}
            />
        </div>
    );
}
