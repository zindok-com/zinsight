-- 카드 등록 방식 도입 전부터 카드를 쓰던 고객 2곳(아이티테크·진독)을 등록·공개 상태로 시작 (2행, 이후 변경은 /admin/cards)
UPDATE `companies`
SET `card_registered_at` = UTC_TIMESTAMP(3), `card_enabled` = true
WHERE `slug` IN ('ittech', 'zindok') AND `card_registered_at` IS NULL;
