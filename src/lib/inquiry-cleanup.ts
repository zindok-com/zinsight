import { prisma } from '@/lib/db';

/** 문의·상담 신청 보관 기간 (개인정보처리방침 제3조: 접수일로부터 1년) */
export const INQUIRY_RETENTION_DAYS = 365;

/** 보관 기간이 지난 제휴 문의와 이전 AEO 진단·상담 신청을 지운다. 지운 건수를 돌려준다 */
export async function deleteExpiredInquiries(now = new Date()) {
    const cutoff = new Date(now.getTime() - INQUIRY_RETENTION_DAYS * 24 * 60 * 60 * 1000);
    const where = { created_at: { lt: cutoff } };
    const [inquiries, consultingRequests] = await prisma.$transaction([
        prisma.inquiry.deleteMany({ where }),
        prisma.consultingRequest.deleteMany({ where }),
    ]);
    return { inquiries: inquiries.count, consultingRequests: consultingRequests.count };
}
