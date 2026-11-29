import { redirectLegacyProfile } from '@/lib/legacy-profile-redirect';

// 영구 유지: 옛 숫자 ID 프로필 주소 → /companies/{slug} 301 (설명: src/lib/legacy-profile-redirect.ts)
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return redirectLegacyProfile(request, id, '');
}
