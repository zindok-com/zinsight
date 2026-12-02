# HANDOFF — zinsight
갱신: 2026-12-03 (KST) · PC: DESKTOP-Q7D07G3 · 브랜치: main · 보관 브랜치: wip/color(다른 PC 로컬)

## 목표
기업 프로필 메타 정리(길이 규칙·구조화 데이터 오류 수정) — 커밋 완료, push는 사용자 승인 대기.
매거진 리드·클로징 작업은 push 완료, 배포 후 운영 확인 남음.

## 현재 상태
- 완료·커밋(push 전): 기업 프로필 메타 길이 정리 + 구조화 데이터 수정
  - 규칙은 src/lib/company-profile-meta.ts: 제목 "{조직명} 기업 프로필", "{조직명}: {지역} {핵심키워드} 기업 프로필"이 30자 이하면 그쪽(꼬리 '| 진사이트' 제외 글자 수, 별칭 제외)
  - 설명 100자·OG 설명 80자, 문장 경계에서 자름(첫 문장 혼자 넘치면 단어 경계 + …). 소개 없으면 자동 문장. keywords 최대 5개
  - BreadcrumbList 지역 단계 ?regionId=, 지역 없으면 생략 / founder 제거 / 주소 시·도 경기도 기본값 제거
  - sitemap과 상세 조회가 PUBLIC_ORGANIZATION_WHERE(src/lib/public-organization.ts) 공유. 지금은 공개·숨김 필드가 없어 조건 없음(전체)
  - 확인: 개발 DB 5곳 전후 비교, Rich Results Test(예스넷 코드) 오류 0, pnpm build 통과
- 완료·push: 리드 요약 블록 스타일 + 클로징 강조 옵션 (82e03b1)
  - 리드: 굵게 700, 17/18px, 줄간격 1.6, 남색 글자, 왼쪽 3px 남색 막대, 아래 #E3E9F3 구분선(after). 기존 <p>에 클래스만, 기울임 없음
  - 클로징 강조(기본 꺼짐): 연한 파란 배경(chip 60%) + 옅은 브랜드색 테두리 + 위 3px 브랜드색 선 + 안쪽 여백 (cfb07d9에서 진하게 조정). 편집 화면 클로징 아래 '클로징 강조' 체크박스
  - 저장: content JSON의 closingHighlight(켰을 때만). DB 스키마 변경 없음
  - 목록 빠른 편집 저장 시 content JSON의 다른 값(closingHighlight·thumbnailAlt·thumbnailCaption) 보존하도록 수정
  - 확인: 개발 DB 기사 48로 공개·미리보기 × 데스크톱/모바일 × 리드 있음/없음·강조 켬/끔 스크린샷, pnpm build 통과. 48번은 임시 수정 후 원본과 동일하게 복구 확인
- 완료·push: 미리보기와 공개 기사 본문 공용 렌더러 통일 (0acfc8b)

## 다음 할 일 (우선순위 순)
0. 기업 프로필 메타 커밋 push(사용자 승인 후). 후속 후보: foundingDate를 ISO 8601로(지금 "2024. 4. 1" 형식, Rich Results 경고), postalCode 없음 경고, subjectOf 기사 image·author 없음 경고, OG 이미지가 전 조직 공통 아이콘
1. cfb07d9·82e03b1·0acfc8b 배포 후 운영 확인: 리드 새 모양, 클로징 기본(점선) 그대로인지
2. 편집기에서 '클로징 강조' 켜고 실제 저장 → 공개 화면 반영 확인 (저장 경로는 아직 미테스트)
3. (확인 필요) 연관 조직 없는 기사는 공개 페이지 xl에서 본문이 1104px까지 넓어짐(코드상 계산, 화면 미확인)
4. 관리자 편집 화면 모바일 가로 넘침 27px — 상단 '애널리틱스' 링크 줄이 원인(기존 문제)
5. 11-30 운영 확인: 301(/magazine/tech-marketing, /insight-radar), CMS 리다이렉트 표·헤드라인 탭, '홈 화면 노출' 건수, id 45·49·51 옛 표기
6. 색 체계 후속: '이렇게 작동합니다' 48px 아이콘 칩, wip/color
7. (사용자) 서치콘솔 sitemap 재제출, 1단계 예시 질문 문구(AiCitationCases.tsx SearchVisual), 네이버 개발자센터 앱 삭제, 문의 메일 환경변수, DB 문구(H14·L17·C12), 대표 결정 C1~C12

## 결정 사항
- 리드 위치는 지금처럼 썸네일 아래 유지(사용자, 12-02). 제목 바로 아래로 옮기지 않음
- 클로징 강조 상자는 연한 파란 배경·테두리·위 3px 선 — 이유: 기사 바탕이 #F6F8FB라 지정색·흰색은 티가 안 남(사용자 요청으로 진하게, 12-02)
- 클로징 강조 플래그는 DB 컬럼 대신 content JSON — 이유: 마이그레이션 불필요, 서버 액션은 허용 키만 DB로 보냄
- 미리보기는 공개 페이지 기준으로 맞춤(사용자)
- 본문 스타일은 ArticleBody에만 둠. 헤더·썸네일 클래스는 MagazinePostDetail과 MagazineFullPreview에 같은 값으로 복사돼 있으니 함께 수정
- `prose prose-zi`는 typography 플러그인이 없어 효과 없음(남겨 둠)
- 고정 리다이렉트는 src/config/fixed-redirects.json에서 관리, DB로 옮기지 않음
- handoff 커밋은 따로 push하지 않고 작업 커밋과 함께 push (Vercel 빌드 절약)

## 주의 · 막힌 점
- dev 서버 실행 중 next typegen·pnpm build 금지
- dev 서버는 새 Tailwind 임의값 클래스를 못 잡을 때가 있음 → dev 서버 재시작
- 이 PC: python은 스토어 스텁, 파일 일괄 수정은 node 사용. 소스는 CRLF. tsx 미설치
- 개발 DB 임시 조회·수정: node --env-file=.env --env-file-if-exists=.env.local 로 mariadb 드라이버(@prisma/adapter-mariadb 의존성) 직접 사용
- 리드 있는 공개 기사만 개발 DB에 있음(test1 id 30은 리드 없음이지만 공개 404)
- 편집 화면에 '자동 임시 보관본' 알림이 뜰 수 있음(열람만 해도 생김)
- 운영 DB는 MariaDB 10.11(CAST AS JSON 없음). mysql 클라이언트 터널 접속 시 --skip-ssl
- 개발 DB 기존 스키마 차이(organization_invites·organization_submissions)는 손대지 않음
- 이 PC에 gh CLI 없음

## 핵심 파일
- src/components/magazine/ArticleBody.tsx — 공용 본문 렌더러(리드·클로징 스타일, closingHighlight)
- src/components/public/magazine/MagazinePostDetail.tsx — 공개 기사 화면
- src/components/admin/magazine/MagazineFullPreview.tsx — 관리자 미리보기
- src/components/admin/magazine/MagazineForm.tsx — 편집 화면(클로징 강조 체크박스, content JSON 저장)
- src/components/admin/magazine/MagazineListTable.tsx — 목록 빠른 편집(content JSON 기타 값 보존)

## 확인 방법
- pnpm db:tunnel(백그라운드) → npx prisma migrate status로 접속 확인
- pnpm exec tsc --noEmit / dev 서버 멈춘 뒤 pnpm build
- pnpm dev → /admin/magazine/edit/48 '미리보기' 탭과 /magazine/mabellemuse-live-news 비교
- curl -s https://api.github.com/repos/zindok-com/zinsight/commits/<sha>/status → Vercel success
