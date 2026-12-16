# HANDOFF — zinsight
갱신: 2026-12-16 16:50 (KST) · PC: DESKTOP-Q7D07G3 · 브랜치: main · 보관 브랜치: wip/color(다른 PC 로컬)

## 목표
조직 통합 리포트(대림대 요청)를 정확·상세하게 — 검색 수치 설명까지 포함한 2쪽 리포트. push 완료, 운영 PDF 인쇄 확인만 남음.

## 현재 상태
- 완료·push: 통합 리포트 검색 수치 정확도·상세도 (878b243, bd4ffff)
  - 기사별 GSC는 articlePagesScope([slug]) 정확 주소(옛 /magazine/{slug}·www 없는 주소 포함). getPagePerformance에 searchType('web'|'image'), rowLimit 1000
  - 페이지별 성과 표: 프로필 행·기사 합계·전체 합계(=상단 '구글 검색 노출'), 클릭률·평균 순위
  - 2쪽 '수치 읽는 법': 조회 vs 노출, 검색 클릭 vs GA4 구글 유입, 이미지 검색 노출(합계 제외), 검색어 공개 비율, 집계 기간. 검색어 0건이면 이유 안내
  - 인쇄 모의 측정 진독 누적: 1쪽 979px·2쪽 1020px(A4 가용 약 1032px, 2쪽 여유 적음)
- 완료·확인: 운영 패스키 — WEBAUTHN_RP_ID 추가·재배포 후 등록·로그인 정상(사용자 확인)
- 완료·push: CMS 리포트 점검 (2e63dd3)
  - 프로필 GA4·GSC 조회를 'slug 포함' → 프로필 경로 정확 일치(src/lib/analytics/page-scope.ts profilePageScope: /companies·옛 /insight-radar, slug·숫자 ID). 진독은 누적 프로필 조회 335→146, 검색 노출 499→86으로 바로잡힘(기사 수치가 섞여 있었음)
  - 리포트 생성 모달: 빈 쪽 인쇄 → 스냅샷 저장 후 /admin/analytics/reports/{id}로 이동. 뷰어 필드 이름 오류(플랫폼 label·sharePct, 지역 sessions) 수정, 인쇄 시 사이드바 숨김
  - 통합 리포트 1쪽 요약·2쪽 상세. 기사 묶음은 articlePagesScope 정규식 한 번 조회. 인쇄 모의 측정 1쪽 906px·2쪽 975px(A4 가용 약 1032px)
- 완료·push: 통합 리포트 첫 버전(d05aff7), 진사이트 카드 제목 '{조직명} | 진사이트'(95a8b09), 메타데이터 3차(8e382f3)
- 완료·커밋(push 전): 프로필 제목·지역 표기 조정 (058e492 뒤 작업 커밋)
  - 프로필 제목 "{조직명}({별칭}) 기업 프로필"(pickTitleAlias: 법인 표기만 다른 별칭 제외, 조직명 20자 초과 시 생략). 지역·핵심키워드 뺌
  - 자동 설명 지역은 짧은 이름, 대학=교육기관·교육/공공/협회/재단=기관
  - 설명 80자 하한 삭제: 한 출처에서 110자까지 문장을 붙이고, 못 얻을 때만 다음 출처
  - /companies 제목=h1, 지역은 공개 조직 수 많은 순·0곳 제외(getServiceAreaLabel). 지역 지면 제목·소개·h1 짧은 이름
- 완료·커밋(push 전): 메타데이터 최종 형식 (058e492)
  - 설명 규칙 src/lib/meta-text.ts fitDescription: 110자 문장 경계. 기사는 요약(summary, 부제 필드 없음) → 리드 → 본문
  - '진사이트'로 시작하는 제목은 pageTitle()(src/lib/site.ts)로 absolute. og:title은 꼬리 없음(buildSocialMetadata). keywords meta 전부 제거
  - 목록·지면 제목 아래 소개글 = 메타 설명과 같은 문장 (/companies, /magazine, 지역 지면, /magazine/news)
  - data-nosnippet: 상단 header, 모바일 메뉴 드로어, 매거진 하위 메뉴 nav, footer
  - 조직 방문 기록 이름은 페이지 제목 파싱 대신 OrganizationTracker name prop
- 완료·push: 기업 프로필 메타 1차 + 구조화 데이터 수정 (1744d15) — BreadcrumbList ?regionId=, founder 제거, 경기도 기본값 제거, sitemap 조건 공유
- 완료·push: 리드 요약 블록 스타일 + 클로징 강조 옵션 (82e03b1)
  - 리드: 굵게 700, 17/18px, 줄간격 1.6, 남색 글자, 왼쪽 3px 남색 막대, 아래 #E3E9F3 구분선(after). 기존 <p>에 클래스만, 기울임 없음
  - 클로징 강조(기본 꺼짐): 연한 파란 배경(chip 60%) + 옅은 브랜드색 테두리 + 위 3px 브랜드색 선 + 안쪽 여백 (cfb07d9에서 진하게 조정). 편집 화면 클로징 아래 '클로징 강조' 체크박스
  - 저장: content JSON의 closingHighlight(켰을 때만). DB 스키마 변경 없음
  - 목록 빠른 편집 저장 시 content JSON의 다른 값(closingHighlight·thumbnailAlt·thumbnailCaption) 보존하도록 수정
  - 확인: 개발 DB 기사 48로 공개·미리보기 × 데스크톱/모바일 × 리드 있음/없음·강조 켬/끔 스크린샷, pnpm build 통과. 48번은 임시 수정 후 원본과 동일하게 복구 확인
- 완료·push: 미리보기와 공개 기사 본문 공용 렌더러 통일 (0acfc8b)

## 다음 할 일 (우선순위 순)
0. 운영에서 통합 리포트 실제 인쇄(PDF)가 2쪽에 맞는지 확인 (기사·카드 링크 많은 조직은 3쪽 가능)
0-1. 후속 후보: 기사 개별 애널리틱스(analytics-actions getPagePerformance(post.slug))는 아직 slug 포함 조건, 조직 애널리틱스 AEO 문구에 조직 이름 빠짐(AeoAnswerIndexSection audit.targetName 빈 값), slug를 바꾼 조직의 옛 slug 경로 조회는 프로필 수치에서 빠짐(예: daelim-uc)
0-2. 메타 관련: 운영 /companies 제목의 지역 순서(공개 조직 수 순) 확인. 운영 /companies 제목의 지역 순서(공개 조직 수 순) 확인. 후속 후보: foundingDate를 ISO 8601로(지금 "2024. 4. 1" 형식, Rich Results 경고), postalCode 없음 경고, subjectOf 기사 image·author 없음 경고, OG 이미지가 전 조직 공통 아이콘
1. cfb07d9·82e03b1·0acfc8b 배포 후 운영 확인: 리드 새 모양, 클로징 기본(점선) 그대로인지
2. 편집기에서 '클로징 강조' 켜고 실제 저장 → 공개 화면 반영 확인 (저장 경로는 아직 미테스트)
3. (확인 필요) 연관 조직 없는 기사는 공개 페이지 xl에서 본문이 1104px까지 넓어짐(코드상 계산, 화면 미확인)
4. 관리자 편집 화면 모바일 가로 넘침 27px — 상단 '애널리틱스' 링크 줄이 원인(기존 문제)
5. 11-30 운영 확인: 301(/magazine/tech-marketing, /insight-radar), CMS 리다이렉트 표·헤드라인 탭, '홈 화면 노출' 건수, id 45·49·51 옛 표기
6. 색 체계 후속: '이렇게 작동합니다' 48px 아이콘 칩, wip/color
7. (사용자) 서치콘솔 sitemap 재제출, 1단계 예시 질문 문구(AiCitationCases.tsx SearchVisual), 네이버 개발자센터 앱 삭제, 문의 메일 환경변수, DB 문구(H14·L17·C12), 대표 결정 C1~C12

## 결정 사항
- 명칭은 "기업 프로필" 유지(진사이트 프로필 안 취소, 사용자 12-03)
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
- 이 PC: python은 스토어 스텁, 파일 일괄 수정은 node 사용. 소스는 CRLF. tsx 미설치(.ts 임시 실행은 node --experimental-strip-types)
- GA4 조회는 운영 호스트만 센다(withProductionHost) → 개발 서버 화면 수치 = 운영 방문 수치
- 개발 DB 임시 조회·수정: node --env-file=.env --env-file-if-exists=.env.local 로 mariadb 드라이버(@prisma/adapter-mariadb 의존성) 직접 사용
- 리드 있는 공개 기사만 개발 DB에 있음(test1 id 30은 리드 없음이지만 공개 404)
- 편집 화면에 '자동 임시 보관본' 알림이 뜰 수 있음(열람만 해도 생김)
- 운영 DB는 MariaDB 10.11(CAST AS JSON 없음). mysql 클라이언트 터널 접속 시 --skip-ssl
- 개발 DB 기존 스키마 차이(organization_invites·organization_submissions)는 손대지 않음
- 이 PC에 gh CLI 없음

## 핵심 파일
- src/lib/analytics/page-scope.ts — GA4·GSC 조회 범위(프로필 정확 경로, 기사 묶음 정규식)
- src/actions/admin/org-combined-report-actions.ts · src/app/admin/companies/[id]/analytics/report/page.tsx — 조직 통합 리포트
- src/components/admin/analytics/ReportExportModal.tsx · src/app/admin/analytics/reports/[id]/ReportSnapshotViewer.tsx — 스냅샷 리포트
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
