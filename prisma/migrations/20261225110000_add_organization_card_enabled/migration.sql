-- 진사이트 카드 공개 여부: 유료 상품이라 기본은 비공개 (추가만). 비공개면 카드 주소·카드 QR이 기업 프로필로 이동
ALTER TABLE `companies`
    ADD COLUMN `card_enabled` BOOLEAN NOT NULL DEFAULT false;
