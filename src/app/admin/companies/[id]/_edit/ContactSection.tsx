'use client';

import { MessageSquare } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { siteConfig } from '@/config/site';
import { OfficialChannelsEditor } from '../OfficialChannelsEditor';
import type { SectionProps } from './org-form';

/** 공식 채널과 문의 연결 */
export function ContactSection({ form, patch }: SectionProps) {
    return (
        <div className="space-y-6">
            <OfficialChannelsEditor
                rows={form.channelRows}
                onChange={(channelRows) => patch({ channelRows })}
                headerCount={siteConfig.radarProfile.headerChannelCount}
            />

            <Card>
                <CardHeader className="pb-4">
                    <CardTitle className="text-base flex items-center gap-2">
                        <MessageSquare className="h-4 w-4 text-blue-600" />
                        문의 연결
                    </CardTitle>
                    <CardDescription>
                        [문의하기]는 연결처 → 이메일 → 전화 순으로 먼저 입력된 하나로 연결됩니다. 모두 비우면 버튼이 숨겨집니다.
                    </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="org-inquiry" className="text-xs font-semibold">문의하기 연결처</Label>
                        <Input
                            id="org-inquiry"
                            value={form.inquiryUrl}
                            onChange={e => patch({ inquiryUrl: e.target.value })}
                            placeholder="https://문의 폼 주소 (mailto:·tel:도 가능)"
                            className="h-9"
                        />
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="org-contact-email" className="text-xs font-semibold">문의 이메일</Label>
                            <Input
                                id="org-contact-email"
                                type="email"
                                value={form.contactEmail}
                                onChange={e => patch({ contactEmail: e.target.value })}
                                placeholder="contact@example.com"
                                className="h-9"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="org-contact-phone" className="text-xs font-semibold">문의 전화</Label>
                            <Input
                                id="org-contact-phone"
                                type="tel"
                                value={form.contactPhone}
                                onChange={e => patch({ contactPhone: e.target.value })}
                                placeholder="031-000-0000"
                                className="h-9"
                            />
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
