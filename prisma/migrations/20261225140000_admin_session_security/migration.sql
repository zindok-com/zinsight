-- 관리자 로그인 보안: 세션 일괄 종료 번호, OTP 재사용 방지, 서버 공용 로그인 시도 제한
ALTER TABLE `admins`
  ADD COLUMN `two_factor_last_step` INTEGER NULL,
  ADD COLUMN `session_version` INTEGER NOT NULL DEFAULT 0;

CREATE TABLE `auth_rate_limits` (
  `key_hash` CHAR(64) NOT NULL,
  `count` INTEGER NOT NULL,
  `reset_at` DATETIME(3) NOT NULL,
  INDEX `auth_rate_limits_reset_at_idx`(`reset_at`),
  PRIMARY KEY (`key_hash`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
