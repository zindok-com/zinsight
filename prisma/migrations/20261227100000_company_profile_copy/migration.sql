-- 기업 프로필 문구 수정 3행 (값이 예전 그대로일 때만 바뀐다)

-- 윤그래피: 한 줄 소개 앞의 "34자 " 삭제
UPDATE `companies`
SET `tagline` = '입찰 제안서와 PPT, IR 자료를 디자인하는 디자인 에이전시', `updated_at` = UTC_TIMESTAMP(3)
WHERE `slug` = 'yoongraphy'
  AND `tagline` = '34자 입찰 제안서와 PPT, IR 자료를 디자인하는 디자인 에이전시';

-- 아이티테크: 유로티어 2026 참가 예정 → 참가 완료
UPDATE `companies`
SET `business_summary` = REPLACE(`business_summary`, '11월에는 독일 EuroTier 2026에 참가할 예정이다.', '11월에는 독일 하노버에서 열린 유로티어 2026(EuroTier 2026)에 참가해 AI CDS를 선보였다.'),
    `updated_at` = UTC_TIMESTAMP(3)
WHERE `slug` = 'ittech'
  AND `business_summary` LIKE '%11월에는 독일 EuroTier 2026에 참가할 예정이다.%';

-- 진독: "리빙 프로필" → "기업 프로필" (기술 키워드의 "기업 리빙 프로필"은 제품 키워드와 겹쳐 삭제)
UPDATE `companies`
SET `business_summary` = REPLACE(REPLACE(`business_summary`, '기업 리빙 프로필 기반의', '기업 프로필 기반의'), '리빙 프로필 유지관리와', '기업 프로필 유지관리와'),
    `core_keywords` = REPLACE(REPLACE(`core_keywords`, ',"기업 리빙 프로필"', ''), '"리빙 프로필 유지관리"', '"기업 프로필 유지관리"'),
    `updated_at` = UTC_TIMESTAMP(3)
WHERE `slug` = 'zindok'
  AND `business_summary` LIKE '%리빙 프로필%';
