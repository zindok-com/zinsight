-- 진사이트 카드 연락처 버튼 문구: 회사별 문구 (추가만, 비어 있으면 기존 '연락처 남기기' 유지)
ALTER TABLE `companies`
    ADD COLUMN `card_lead_label` VARCHAR(20) NULL;
