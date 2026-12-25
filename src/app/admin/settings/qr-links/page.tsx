import { redirect } from 'next/navigation';

// 옛 'QR 연결 관리' 주소(즐겨찾기) → 진사이트 카드 관리의 QR 연결
export default function QrLinksRedirectPage() {
    redirect('/admin/cards?section=qr');
}
