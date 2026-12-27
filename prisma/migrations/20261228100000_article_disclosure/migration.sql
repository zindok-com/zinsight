-- 기사 제목 위 표시 종류 (none | ad | sponsored | partner | operator | client)
ALTER TABLE `magazine_posts` ADD COLUMN `disclosure` VARCHAR(20) NOT NULL DEFAULT 'none';

-- 지금 표시를 그대로 옮긴다: 산학협력은 '협력 기관', 나머지 유료 기사는 '협찬'
UPDATE `magazine_posts` p
JOIN `magazine_categories` c ON c.`id` = p.`category_id`
SET p.`disclosure` = IF(c.`slug` = 'edu-collab', 'partner', 'sponsored')
WHERE p.`isPaid` = 1;
