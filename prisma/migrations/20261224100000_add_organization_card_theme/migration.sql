-- 진사이트 카드 디자인 테마: 테마 종류, 대표색·보조색, 테마 배경용 투명 로고 (모두 추가만, 기존 카드는 기본 테마 유지)
ALTER TABLE `companies`
    ADD COLUMN `card_theme` VARCHAR(20) NOT NULL DEFAULT 'default',
    ADD COLUMN `card_color` VARCHAR(7) NULL,
    ADD COLUMN `card_color_sub` VARCHAR(7) NULL,
    ADD COLUMN `card_logo_url` VARCHAR(512) NULL;
