import type { Metadata } from 'next';
import Link from 'next/link';
import { Shield, FileText, Ban, AlertTriangle, Scale } from 'lucide-react';
import { buildSocialMetadata } from '@/lib/site';
import { siteConfig } from '@/config/site';

const domain = "www.zinsight.co.kr";
const baseUrl = `https://${domain}`;

export const metadata: Metadata = {
    title: '이용약관',
    description: '진사이트 서비스 이용약관. 서비스 이용 조건, 콘텐츠 저작권, 데이터 대량 복제 금지와 책임 범위를 안내합니다.',
    alternates: {
        canonical: `${baseUrl}/terms`,
    },
    ...buildSocialMetadata({
        title: '이용약관',
        description: '진사이트 서비스 이용약관. 서비스 이용 조건, 콘텐츠 저작권, 데이터 대량 복제 금지와 책임 범위를 안내합니다.',
        path: '/terms',
    }),
};

const sections = [
    { id: 'sec-1', title: '제1조 (목적)' },
    { id: 'sec-2', title: '제2조 (용어의 정의)' },
    { id: 'sec-3', title: '제3조 (약관의 개정 및 효력)' },
    { id: 'sec-4', title: '제4조 (서비스의 제공 및 변경)' },
    { id: 'sec-5', title: '제5조 (지식재산권 및 데이터 대량 복제 금지)' },
    { id: 'sec-6', title: '제6조 (회사의 책임 제한 및 면책)' },
    { id: 'sec-7', title: '제7조 (손해배상 및 관할법원)' },
];

export default function TermsPage() {
    return (
        <div className="min-h-screen bg-zi-surface text-zi-on-surface pb-24">
            <div className="mx-auto max-w-[1024px] px-6 pt-16">
                
                {/* ─────────────────────────────── */}
                {/* 헤더 섹션 */}
                {/* ─────────────────────────────── */}
                <div className="text-center mb-16">
                    <h1 className="font-h1 font-bold text-[36px] md:text-[44px] leading-tight text-zi-primary mb-4 tracking-tight uppercase">
                        Terms of Service
                    </h1>
                    <p className="text-body-md text-zi-on-surface-variant max-w-lg mx-auto">
                        진사이트를 이용할 때 알아야 할 권리와 의무를 안내합니다.
                    </p>
                </div>

                {/* ─────────────────────────────── */}
                {/* 미려한 탭 스위처 */}
                {/* ─────────────────────────────── */}
                <div className="flex justify-center border-b border-zi-divider mb-16">
                    <div className="flex gap-12 font-ui-label text-ui-label font-bold tracking-widest text-[14px]">
                        <Link 
                            href="/terms" 
                            className="pb-4 border-b-2 border-zi-primary text-zi-primary uppercase transition-all"
                        >
                            이용약관 (Terms)
                        </Link>
                        <Link 
                            href="/privacy" 
                            className="pb-4 border-b-2 border-transparent text-zi-outline hover:text-zi-primary uppercase transition-all"
                        >
                            개인정보처리방침 (Privacy)
                        </Link>
                    </div>
                </div>

                {/* ─────────────────────────────── */}
                {/* 2열 메인 레이아웃 */}
                {/* ─────────────────────────────── */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
                    
                    {/* 좌측 스티키 앵커 메뉴 (Desktop 전용) */}
                    <aside className="hidden lg:block lg:col-span-4 sticky top-[131px] bg-zi-surface-container-low/40 p-6 rounded-zi-card border border-zi-divider">
                        <div className="flex items-center gap-2 mb-6 pb-4 border-b border-zi-divider">
                            <Scale className="w-5 h-5 text-zi-primary" />
                            <span className="font-ui-label text-ui-label font-bold text-zi-primary tracking-widest uppercase">
                                Quick Navigation
                            </span>
                        </div>
                        <nav className="flex flex-col gap-3 font-ui-label text-[13px]">
                            {sections.map((sec) => (
                                <a 
                                    key={sec.id} 
                                    href={`#${sec.id}`}
                                    className="text-zi-on-surface-variant hover:text-zi-primary hover:underline transition-colors block leading-relaxed"
                                >
                                    {sec.title}
                                </a>
                            ))}
                        </nav>
                    </aside>

                    {/* 우측 약관 본문 기술 */}
                    <div className="lg:col-span-8 flex flex-col gap-12">
                        
                        <div className="text-right text-[12px] text-zi-outline font-ui-label mb-4">
                            시행일자: 2027년 1월 4일 (이전 약관 시행일: 2026년 5월 18일)
                        </div>

                        {/* 제1조 */}
                        <section id="sec-1" className="scroll-mt-32 border-b border-zi-divider pb-8">
                            <h2 className="font-h3 font-bold text-h3 text-zi-primary mb-4 flex items-center gap-2.5">
                                <span className="bg-zi-surface-container-highest px-3 py-1 rounded-full text-[12px] font-bold text-zi-blue font-ui-label">01</span>
                                제1조 (목적)
                            </h2>
                            <p className="text-body-md text-zi-on-surface-variant leading-[1.8]">
                                본 약관은 {siteConfig.company.name}(이하 &quot;회사&quot;)가 운영하는 지역 기업 미디어 플랫폼 진사이트(이하 &quot;서비스&quot;)의 이용과 관련하여 회사와 이용자의 권리, 의무 및 책임 사항을 규정함을 목적으로 합니다.
                            </p>
                        </section>

                        {/* 제2조 */}
                        <section id="sec-2" className="scroll-mt-32 border-b border-zi-divider pb-8">
                            <h2 className="font-h3 font-bold text-h3 text-zi-primary mb-4 flex items-center gap-2.5">
                                <span className="bg-zi-surface-container-highest px-3 py-1 rounded-full text-[12px] font-bold text-zi-blue font-ui-label">02</span>
                                제2조 (용어의 정의)
                            </h2>
                            <div className="text-body-md text-zi-on-surface-variant leading-[1.8] flex flex-col gap-3">
                                <p>1. <strong>&quot;서비스&quot;</strong>란 회사가 제공하는 진사이트 매거진, 기업 프로필, 진사이트 카드와 이에 딸린 기능을 말합니다.</p>
                                <p>2. <strong>&quot;이용자&quot;</strong>란 서비스에 접속하여 이용하는 개인, 기업 및 기관을 말합니다. 서비스는 회원가입 없이 이용할 수 있습니다.</p>
                                <p>3. <strong>&quot;콘텐츠&quot;</strong>란 서비스에 게시된 기사, 기업 정보, 이미지, 영상 등의 자료를 말합니다.</p>
                            </div>
                        </section>

                        {/* 제3조 */}
                        <section id="sec-3" className="scroll-mt-32 border-b border-zi-divider pb-8">
                            <h2 className="font-h3 font-bold text-h3 text-zi-primary mb-4 flex items-center gap-2.5">
                                <span className="bg-zi-surface-container-highest px-3 py-1 rounded-full text-[12px] font-bold text-zi-blue font-ui-label">03</span>
                                제3조 (약관의 개정 및 효력)
                            </h2>
                            <div className="text-body-md text-zi-on-surface-variant leading-[1.8] flex flex-col gap-3">
                                <p>1. 본 약관은 서비스 웹사이트에 게시함으로써 효력이 발생합니다.</p>
                                <p>2. 회사는 관계 법령을 위배하지 않는 범위 내에서 본 약관을 개정할 수 있으며, 변경된 약관은 적용일자 7일 전(이용자에게 불리한 변경은 30일 전)부터 웹사이트에 게시합니다.</p>
                                <p>3. 이용자가 개정 약관의 효력 발생일 이후에도 서비스를 계속 이용할 경우, 개정된 약관 조항에 동의한 것으로 간주합니다.</p>
                            </div>
                        </section>

                        {/* 제4조 */}
                        <section id="sec-4" className="scroll-mt-32 border-b border-zi-divider pb-8">
                            <h2 className="font-h3 font-bold text-h3 text-zi-primary mb-4 flex items-center gap-2.5">
                                <span className="bg-zi-surface-container-highest px-3 py-1 rounded-full text-[12px] font-bold text-zi-blue font-ui-label">04</span>
                                제4조 (서비스의 제공 및 변경)
                            </h2>
                            <div className="text-body-md text-zi-on-surface-variant leading-[1.8] flex flex-col gap-3">
                                <p>1. 회사는 지역 기업과 기관을 소개하는 기사와 기업 정보를 연중무휴 24시간 제공함을 원칙으로 합니다.</p>
                                <p>2. 설비의 보수 점검, 교체 및 고장, 통신 두절 또는 운영상의 불가피한 사유가 발생한 경우 서비스 제공을 일시적으로 중단할 수 있으며, 이 경우 지체 없이 공지합니다.</p>
                            </div>
                        </section>

                        {/* 제5조 (저작권 & 크롤링 금지 - 강조 카드) */}
                        <section id="sec-5" className="scroll-mt-32 border-b border-zi-divider pb-8">
                            <h2 className="font-h3 font-bold text-h3 text-zi-primary mb-6 flex items-center gap-2.5">
                                <span className="bg-zi-surface-container-highest px-3 py-1 rounded-full text-[12px] font-bold text-zi-blue font-ui-label">05</span>
                                제5조 (지식재산권 및 데이터 대량 복제 금지)
                            </h2>
                            
                            <div className="bg-red-500/5 border border-red-500/20 rounded-zi-card p-6 mb-6 flex items-start gap-4">
                                <Ban className="w-6 h-6 text-red-500 shrink-0 mt-0.5" />
                                <div>
                                    <h4 className="font-h4 text-[16px] text-red-500 font-bold mb-2">
                                        콘텐츠 무단 이용 및 데이터 대량 복제 금지
                                    </h4>
                                    <p className="text-[13.5px] text-zi-on-surface-variant leading-relaxed">
                                        검색엔진과 AI 검색 서비스의 통상적인 수집은 허용합니다. 기사와 기업 정보를 허락 없이 옮겨 싣거나 데이터베이스를 대량으로 복제하는 행위는 금지합니다.
                                    </p>
                                </div>
                            </div>

                            <div className="text-body-md text-zi-on-surface-variant leading-[1.8] flex flex-col gap-3">
                                <p>1. 회사가 작성하여 서비스에 게재한 기사, 편집물 및 디자인의 저작권과 기타 지식재산권은 회사에 있습니다. 기업·기관이 제공한 로고, 사진, 자료의 권리는 해당 권리자에게 있습니다.</p>
                                <p>2. 이용자는 회사의 사전 서면 승낙 없이 콘텐츠를 복제, 송신, 출판, 배포, 방송하는 등의 방법으로 영리 목적으로 이용하거나 재판매할 수 없습니다. 출처를 밝힌 링크 공유와 저작권법이 허용하는 인용은 가능합니다.</p>
                                <p>3. <strong>자동 수집</strong>: 검색엔진과 AI 검색 서비스가 robots.txt에 따라 검색·답변 제공을 위해 수집하는 것은 허용합니다. 그 밖에 자동화된 수단으로 데이터베이스의 전부 또는 상당 부분을 복제하거나, 이를 재판매하거나, 서비스 운영에 지장을 주는 행위는 금지합니다. 위반한 경우 회사는 접속을 제한하고 관련 법령에 따라 손해배상을 청구할 수 있습니다.</p>
                            </div>
                        </section>

                        {/* 제6조 (책임 제한 - 강조 카드) */}
                        <section id="sec-6" className="scroll-mt-32 border-b border-zi-divider pb-8">
                            <h2 className="font-h3 font-bold text-h3 text-zi-primary mb-6 flex items-center gap-2.5">
                                <span className="bg-zi-surface-container-highest px-3 py-1 rounded-full text-[12px] font-bold text-zi-blue font-ui-label">06</span>
                                제6조 (회사의 책임 제한 및 면책)
                            </h2>

                            <div className="bg-zi-blue/5 border border-zi-blue/20 rounded-zi-card p-6 mb-6 flex items-start gap-4">
                                <AlertTriangle className="w-6 h-6 text-zi-blue shrink-0 mt-0.5" />
                                <div>
                                    <h4 className="font-h4 text-[16px] text-zi-blue font-bold mb-2">
                                        참고 자료로서의 정보
                                    </h4>
                                    <p className="text-[13.5px] text-zi-on-surface-variant leading-relaxed">
                                        진사이트가 제공하는 정보는 의사결정을 돕는 참고 자료이며, 투자, 고용, 거래의 결과를 보장하지 않습니다.
                                    </p>
                                </div>
                            </div>

                            <div className="text-body-md text-zi-on-surface-variant leading-[1.8] flex flex-col gap-3">
                                <p>1. 회사가 서비스 내에서 제공하는 기사와 기업 정보는 취재 내용과 기업·기관이 제공한 자료를 바탕으로 작성한 <strong>참고 자료</strong>입니다.</p>
                                <p>2. 회사는 정보를 정확하게 제공하기 위해 노력하지만 완전성과 최신성을 보증하지 않습니다. 이용자가 정보를 바탕으로 한 투자, 채용, 계약 등의 결과에 대해서는 회사의 고의 또는 과실이 없는 한 책임을 지지 않습니다. 잘못된 정보를 알려 주시면 확인한 뒤 바로잡습니다.</p>
                                <p>3. 회사는 천재지변, 전시 사태, 국가 비상사태, 디도스(DDoS) 공격 및 기간통신사업자의 회선 장애 등 불가항력적인 외부 원인으로 인하여 서비스를 제공할 수 없게 된 경우에는 그에 대한 책임이 면제됩니다.</p>
                            </div>
                        </section>

                        {/* 제7조 */}
                        <section id="sec-7" className="scroll-mt-32 pb-8">
                            <h2 className="font-h3 font-bold text-h3 text-zi-primary mb-4 flex items-center gap-2.5">
                                <span className="bg-zi-surface-container-highest px-3 py-1 rounded-full text-[12px] font-bold text-zi-blue font-ui-label">07</span>
                                제7조 (손해배상 및 관할법원)
                            </h2>
                            <div className="text-body-md text-zi-on-surface-variant leading-[1.8] flex flex-col gap-3">
                                <p>1. 이용자 또는 회사가 본 약관의 규정을 위반하여 상대방에게 손해를 입힌 경우, 그 귀책 당사자는 상대방이 입은 실제 손해에 대하여 배상할 책임이 있습니다.</p>
                                <p>2. 회사와 이용자 간에 발생한 분쟁에 관한 소송은 대한민국의 법률을 준거법으로 하며, 민사소송법이 규정하는 회사 본사 소재지의 관할법원을 제1심 전속 관할법원으로 합니다.</p>
                            </div>
                        </section>

                    </div>
                </div>

            </div>
        </div>
    );
}
