-- 대가 없는 기사 정정 (2026-12-28 사용자 확인)

-- 브라보캠프: '협찬' 삭제
UPDATE `magazine_posts` SET `disclosure` = 'none', `isPaid` = 0
WHERE `slug` = 'vravocamp-astra-carbon-cbam-esg-solution' AND `disclosure` = 'sponsored';

-- 대림대 2건: '협력 기관' 표시는 유지하고 유료 기사 값만 해제
UPDATE `magazine_posts` SET `isPaid` = 0
WHERE `slug` IN ('daelim-techfair-news', 'ai-bootcamp-daelim-college') AND `disclosure` = 'partner';
