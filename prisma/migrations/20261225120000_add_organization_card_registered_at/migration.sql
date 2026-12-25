-- 진사이트 카드 등록 시각: 등록한 회사만 카드 관리 목록에 나오고 공개할 수 있음 (추가만, 비어 있으면 미등록)
ALTER TABLE `companies`
    ADD COLUMN `card_registered_at` DATETIME(3) NULL;
