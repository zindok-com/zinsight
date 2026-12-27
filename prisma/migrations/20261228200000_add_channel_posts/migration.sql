-- 공식 채널 소식: 채널별 켜기·갱신 상태와 최신 글 (기본 꺼짐이라 배포만으로 화면이 바뀌지 않음)
-- AlterTable
ALTER TABLE `organization_channels`
    ADD COLUMN `news_enabled` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `news_source_id` VARCHAR(64) NULL,
    ADD COLUMN `news_checked_at` DATETIME(3) NULL,
    ADD COLUMN `news_error` VARCHAR(200) NULL;

-- CreateTable
CREATE TABLE `organization_channel_posts` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `channel_id` INTEGER NOT NULL,
    `external_id` VARCHAR(100) NOT NULL,
    `title` VARCHAR(300) NOT NULL,
    `url` VARCHAR(512) NOT NULL,
    `published_at` DATETIME(3) NOT NULL,
    `is_hidden` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `organization_channel_posts_channel_id_external_id_key`(`channel_id`, `external_id`),
    INDEX `organization_channel_posts_channel_id_published_at_idx`(`channel_id`, `published_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `organization_channel_posts` ADD CONSTRAINT `organization_channel_posts_channel_id_fkey` FOREIGN KEY (`channel_id`) REFERENCES `organization_channels`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
