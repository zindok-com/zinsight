import { createHmac } from 'node:crypto';
import { prisma } from '@/lib/db';
import { rateLimit } from '@/lib/rate-limit';
import { getTokenSecret } from '@/lib/token-config';

/**
 * 로그인·OTP용 시도 제한. DB에 세므로 서버 인스턴스가 여러 개여도 합산됩니다.
 * 키(IP·아이디)는 원문 대신 HMAC만 저장. DB 오류는 그대로 던져 로그인을 막습니다(확인 없이 통과시키지 않음).
 */
export async function authRateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
    // 같은 서버에 몰리는 요청은 DB까지 가지 않게 먼저 거름
    if (!rateLimit(`auth:${key}`, limit, windowMs)) return false;

    const keyHash = createHmac('sha256', getTokenSecret()).update(`auth-rate:${key}`).digest('hex');
    const now = new Date();
    const resetAt = new Date(now.getTime() + windowMs);
    // count를 먼저 계산해야 함 (MySQL은 왼쪽부터 대입하므로 이때 reset_at은 아직 이전 값)
    await prisma.$executeRaw`
        INSERT INTO auth_rate_limits (key_hash, count, reset_at) VALUES (${keyHash}, 1, ${resetAt})
        ON DUPLICATE KEY UPDATE
            count = IF(reset_at <= ${now}, 1, count + 1),
            reset_at = IF(reset_at <= ${now}, ${resetAt}, reset_at)`;
    const row = await prisma.authRateLimit.findUnique({ where: { key_hash: keyHash }, select: { count: true } });

    // 지난 기록 정리 (별도 크론 없이 100건 중 1건꼴)
    if (Math.random() < 0.01) {
        await prisma.authRateLimit.deleteMany({ where: { reset_at: { lt: now } } }).catch(() => {});
    }
    return !!row && row.count <= limit;
}
