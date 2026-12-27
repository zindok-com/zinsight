-- 사이트 점검 확정 항목 (2026-12-27). 값이 예전 그대로일 때만 바뀐다

-- C1. 광고: 뉴데이 3건
UPDATE `magazine_posts` SET `disclosure` = 'ad', `isPaid` = 1
WHERE `slug` IN ('ai-health-newday-profile', 'cancer-skincare-newday-interview', 'cancer-community-newday-news')
  AND `disclosure` IN ('none', 'sponsored');

-- C1. 표시 삭제: 예스넷 3건, 이피브, 조지컴퍼니
UPDATE `magazine_posts` SET `disclosure` = 'none', `isPaid` = 0
WHERE `slug` IN ('codai-yesnet-profile', 'data-integration-codai-news', 'order-management-qnector-profile', 'cooling-pore-epeav-profile', 'ai-shortform-marketing-automation-supershorts')
  AND `disclosure` = 'sponsored';

-- C1. 마케팅 고객사: 아이티테크 3건
UPDATE `magazine_posts` SET `disclosure` = 'client', `isPaid` = 0
WHERE `slug` IN ('japan-agri-ittech', 'eurotier-ittech-news', 'korea-japan-forum-ittech')
  AND `disclosure` IN ('none', 'sponsored');

-- C1·B2. 운영사 당사자: 3자 협약 (진사이트 소식에도 나온다)
UPDATE `magazine_posts` SET `disclosure` = 'operator'
WHERE `slug` = 'industry-academia-zindok-mou' AND `disclosure` = 'none';

-- A7. 메인: 대표 1건과 주요 4건만 남긴다
UPDATE `magazine_posts` SET `isInHomeSection` = 0
WHERE `isInHomeSection` = 1
  AND `slug` NOT IN ('demo-day-theums-award', 'proposal-design-yoongraphy-profile', 'future-automotive-daelim-exchange', 'distribution-meetup-aba', 'industry-academia-zindok-mou');
UPDATE `magazine_posts` SET `isInHomeSection` = 1
WHERE `slug` IN ('demo-day-theums-award', 'proposal-design-yoongraphy-profile', 'future-automotive-daelim-exchange', 'distribution-meetup-aba', 'industry-academia-zindok-mou')
  AND `isInHomeSection` = 0;
UPDATE `magazine_posts` SET `isPortalFeatured` = 0
WHERE `slug` = 'order-management-qnector-profile' AND `isPortalFeatured` = 1;
UPDATE `magazine_posts` SET `isPortalFeatured` = 1
WHERE `slug` = 'demo-day-theums-award' AND `isPortalFeatured` = 0;

-- A5. 이태경 소개
UPDATE `authors` SET `bio` = '지역 기업을 취재하고 소개하는 기업 미디어 플랫폼 진사이트를 운영하는 진독 대표'
WHERE `slug` = 'taegyeong_lee' AND `bio` LIKE 'AI 기반 B2B 인텔리전스 미디어 플랫폼 Zinsight를 운영하는%';

-- D2. 슬로건: 진독 프로필 한 줄 소개
UPDATE `companies` SET `tagline` = 'AI가 찾을 수 있는 기업 정보를 만듭니다', `updated_at` = UTC_TIMESTAMP(3)
WHERE `slug` = 'zindok' AND `tagline` = 'AI가 가장 먼저 찾는 기업으로 만듭니다';
