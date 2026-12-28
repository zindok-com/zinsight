-- 기사 데이터 2차 정리 (2026-12-28 사용자 요청). 값이 예전 그대로일 때만 바뀐다

-- 1) 한일교류포럼 기사를 안양 지면으로 이동 (예상 1행). 옛 주소 301은 src/config/fixed-redirects.json
UPDATE `magazine_posts` SET `region_id` = (SELECT `id` FROM `regions` WHERE `slug` = 'anyang')
WHERE `slug` = 'korea-japan-forum-ittech' AND `region_id` IS NULL;

-- 2) 협력 기관을 대가 없이 다룬 기사에 '협력 기관' 표시 (예상 3행)
UPDATE `magazine_posts` SET `disclosure` = 'partner'
WHERE `slug` IN ('future-automotive-daelim-exchange', 'overseas-training-daelim-university', 'distribution-meetup-aba')
  AND `disclosure` = 'none' AND `isPaid` = 0;

-- 3) 대가 없는 기사 본문 링크의 "sponsored" 표시 제거. 돈을 받은 곳은 뉴데이뿐 (예상 5행, 링크 9개)
UPDATE `magazine_posts` SET `content` = REPLACE(`content`, ' \\"sponsored\\")', ')')
WHERE `slug` IN ('cooling-pore-epeav-profile', 'ai-bootcamp-daelim-college', 'daelim-techfair-news', 'career-analysis-narrivo-profile', 'mabellemuse-live-news')
  AND `isPaid` = 0 AND `content` LIKE '%sponsored%';

-- 4) 이피브 기사 끝의 파트너십 문장 삭제 (예상 1행)
UPDATE `magazine_posts` SET `content` = REPLACE(`content`, '\\n\\n본 기사는 이피브와의 파트너십으로 제작된 콘텐츠입니다.', '')
WHERE `slug` = 'cooling-pore-epeav-profile' AND `isPaid` = 0 AND `content` LIKE '%본 기사는 이피브와의 파트너십으로 제작된 콘텐츠입니다.%';

-- 5) 이종섭 작성자 소개 (예상 1행)
UPDATE `authors` SET `bio` = '지역 기업을 취재하고 소개하는 기업 미디어 플랫폼 진사이트를 개발하고 운영하는 진독 CTO'
WHERE `slug` = 'jongsub_lee' AND `bio` LIKE '데이터 가치 증명 플랫폼 진독(Zindok)의 기술전략이사로서%';
