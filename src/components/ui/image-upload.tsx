'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Upload, X, ImageIcon, Loader2 } from 'lucide-react';
import { getMediaUploadUrl, finalizeMediaUpload } from '@/actions/upload';
import { refreshCachedImage } from '@/lib/image-variants';
import { toast } from 'sonner';
import Image from 'next/image';
import { StorageImageSelectorModal } from '@/components/admin/storage/StorageImageSelectorModal';

interface ImageUploadProps {
    value?: string;
    onChange: (url: string) => void;
    onRemove: () => void;
    validateWidth?: boolean;
}

export function ImageUpload({ value, onChange, onRemove, validateWidth = true }: ImageUploadProps) {
    const [isUploading, setIsUploading] = useState(false);
    const [isSelectorOpen, setIsSelectorOpen] = useState(false);

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Basic validation
        if (!file.type.startsWith('image/')) {
            toast.error('이미지 파일만 업로드 가능합니다.');
            return;
        }

        if (file.size > 20 * 1024 * 1024) {
            toast.error('파일 크기는 20MB 이하여야 합니다.');
            return;
        }

        const checkImageDimension = (file: File): Promise<boolean> => {
            return new Promise((resolve) => {
                if (!validateWidth) {
                    resolve(true);
                    return;
                }
                const img = new window.Image();
                const objectUrl = URL.createObjectURL(file);
                img.onload = () => {
                    URL.revokeObjectURL(objectUrl);
                    if (img.width < 1200) {
                        toast.error(`이미지 가로폭이 너무 작습니다 (현재: ${img.width}px). 구글 디스커버 최적화를 위해 최소 1200px 이상이어야 합니다.`);
                        resolve(false);
                    } else {
                        resolve(true);
                    }
                };
                img.onerror = () => {
                    URL.revokeObjectURL(objectUrl);
                    toast.error('이미지 파일을 읽을 수 없습니다.');
                    resolve(false);
                };
                img.src = objectUrl;
            });
        };

        const isValidDimension = await checkImageDimension(file);
        if (!isValidDimension) return;

        setIsUploading(true);

        try {
            // 1단계: Server Action을 통해 Presigned PUT URL 및 최종 공개 URL 발급
            const { uploadUrl, fileUrl, processKey } = await getMediaUploadUrl(file.name, file.type, 'thumbnails', undefined, file.size);

            // 2단계: 브라우저에서 NCP Object Storage로 직접 PUT 업로드
            const uploadRes = await fetch(uploadUrl, {
                method: 'PUT',
                headers: {
                    'Content-Type': file.type,
                    'x-amz-acl': 'public-read',
                },
                body: file,
            });

            if (!uploadRes.ok) {
                throw new Error(`스토리지 업로드 실패 (HTTP ${uploadRes.status})`);
            }

            // 3단계: 서버에서 WebP(가로 최대 1600px)로 변환한 최종 주소 사용
            const finalUrl = processKey
                ? (await finalizeMediaUpload(processKey, file.name, 'thumbnails')).fileUrl
                : fileUrl;

            await refreshCachedImage(finalUrl);
            onChange(finalUrl);
            toast.success('이미지가 업로드되었습니다.');
        } catch (error: any) {
            console.error('Direct upload error:', error);
            toast.error(error?.message || '업로드 실패했습니다.');
        } finally {
            setIsUploading(false);
            if (e.target) e.target.value = '';
        }
    };

    return (
        <div className="space-y-4 w-full">
            <div className="flex flex-wrap items-center gap-4">
                {value ? (
                    <div className="relative w-36 h-36 shrink-0 rounded-lg overflow-hidden border border-slate-200">
                        <Image
                            src={value}
                            alt="Thumbnail"
                            fill
                            sizes="400px"
                            className="object-contain bg-slate-50"
                        />
                        <button
                            onClick={onRemove}
                            className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full hover:bg-red-600 transition-colors shadow-sm"
                            type="button"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                ) : (
                    <div className="w-36 h-36 shrink-0 rounded-lg border-2 border-dashed border-slate-300 flex flex-col items-center justify-center bg-slate-50 text-slate-400">
                        <ImageIcon className="w-10 h-10 mb-2 opacity-50" />
                        <span className="text-xs font-semibold">이미지 없음</span>
                    </div>
                )}

                <div className="min-w-[180px] flex-1 space-y-2">
                    <input
                        type="file"
                        id="thumbnail-upload"
                        className="hidden"
                        accept="image/*"
                        onChange={handleUpload}
                        disabled={isUploading}
                    />
                    <div className="flex flex-wrap gap-2 items-center">
                        <label htmlFor="thumbnail-upload" className="cursor-pointer">
                            <Button
                                type="button"
                                variant="outline"
                                className="pointer-events-none"
                                disabled={isUploading}
                            >
                                <span className="inline-flex items-center whitespace-nowrap">
                                    {isUploading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            업로드 중...
                                        </>
                                    ) : (
                                        <>
                                            <Upload className="w-4 h-4 mr-2" />
                                            이미지 업로드
                                        </>
                                    )}
                                </span>
                            </Button>
                        </label>

                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsSelectorOpen(true)}
                            disabled={isUploading}
                            className="bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100 hover:text-indigo-800 font-semibold"
                        >
                            <ImageIcon className="w-4 h-4 mr-2 text-indigo-600" />
                            보관함에서 선택
                        </Button>
                    </div>
                    
                    <p className="text-[10px] text-slate-500 mt-2 font-medium">
                        {validateWidth ? '필수 사이즈: 가로 1200px 이상 (최대 20MB)' : '권장 사이즈: 1:1 비율 (최대 20MB)'}
                    </p>
                </div>
            </div>

            <StorageImageSelectorModal
                isOpen={isSelectorOpen}
                onClose={() => setIsSelectorOpen(false)}
                onSelect={(url) => onChange(url)}
            />
        </div>
    );
}
