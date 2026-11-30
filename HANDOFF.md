# HANDOFF — zinsight
갱신: 2026-11-30 11:50 (KST) · PC: DESKTOP-D7TTIN2 · 브랜치: main (origin 대비 handoff 커밋 2개 앞섬, 다음 작업 커밋과 함께 push) · 보관 브랜치: wip/color(로컬, 이제 불필요)

## 목표
명칭 변경('인사이트 레이더' → '기업 프로필') 마무리. 코드·주소·개발 DB·운영 DB 모두 완료, 운영 공개 페이지 캐시 반영만 확인하면 끝.

## 현재 상태
- 완료: 운영 DB 기사 본문 옛 명칭 정리 (2026-11-30 11:4x, 한 트랜잭션 7행 COMMIT, DB 작업이라 커밋 없음)
  - magazine_posts id 42·43·44·50 content: /insight-radar/<slug> 링크 → /companies/<slug>
  - id 45: 진독 링크 + 문장 다듬음 ("기업 프로필을 모은 인사이트 레이더와…" → "기업별 정보를 정리한 기업 프로필과… 해당 기업의 프로필 페이지에…")
  - id 49: '대림대학교' 링크가 aba(안양산업진흥원)를 가리키던 기존 오류 → /companies/daelim-college
  - id 51: 미치환 자리표시자 INSIGHT_RADAR_PROFILE_URL → /companies/newday
  - 적용 후 재조회: 대상 필드(기업·기사·카테고리·저자·채널·카드)에 옛 표기 0건, redirects 표에도 없음
  - 진독 프로필(companies 233) 등 기업 필드는 작업 시점에 이미 옛 명칭 없음(사용자가 관리자 화면에서 고친 것으로 추정)
- 확인 대기: 운영 공개 기사 페이지(/magazine/local/<지역>/<slug>, ISR 1시간)는 11:46 기준 아직 옛 캐시. 1시간 내 자동 반영 또는 Vercel Redeploy·관리자 화면 저장으로 즉시 반영
- 완료·운영 배포: 색 체계 B안 (50f8dbb). 토큰은 tailwind.config.ts ziColors 한 곳
- 완료·운영 배포: 명칭·주소 변경 (4d4e90c). 옛 주소 301 한 번에 도착, sitemap 옛 주소 0건
- 완료·운영 배포: Next.js 16.4.6 (7e2430d)
- 완료: 개발 DB 콘텐츠 옛 명칭 정리 7행. 로그 표(visitor_org_logs·aeo_audit_logs)는 과거 기록이라 그대로
- 보관: wip/color(202a68c)의 manifest·application-name(사이트 이름 신호)만 미반영 — 필요하면 따로 옮길 것

## 다음 할 일 (우선순위 순)
1. 운영 기사 7건 캐시 반영 확인: 45(문장), 49(대림대학교 링크), 51(뉴데이 링크). curl로 본문에 insight-radar·INSIGHT_RADAR·인사이트 레이더 0건인지
2. 색 체계 후속(확인 필요): '이렇게 작동합니다' 48px 아이콘 칩은 구조 변경이라 미적용, 지역 칩 장미색·성공/오류 색은 유지
3. (사용자) 서치콘솔 sitemap 재제출
4. (사용자) 1단계 예시 질문 문구 확정 — AiCitationCases.tsx SearchVisual
5. 색 보완 시안 확정 후 wip/color 이어서 작업
6. 이전 사용자 할 일: 네이버 개발자센터 앱 삭제, 문의 메일 환경변수 확인, DB 문구 수정(H14·L17·C12), 대표 결정 C1~C12

## 결정 사항
- 운영 DB 문구는 일괄 REPLACE 대신 필드 전문을 읽고 문맥별로 고침 — 이유: 단순 치환 시 "기업 프로필을 모은 기업 프로필" 같은 중복 문장, 잘못된 링크(49)·자리표시자(51)를 못 잡음
- 운영 DB UPDATE는 id + 원래 값 일치 조건, 1행이 아니면 전체 롤백
- handoff 커밋은 따로 push하지 않고 다음 작업 커밋과 함께 push — 이유: handoff만 push하면 Vercel 운영 빌드가 한 번 더 돔
- 옛 /insight-radar 리다이렉트는 영구 유지 — 이유: 검색 색인·외부 링크·인쇄된 QR(/links)
- 라우트 파라미터 이름은 [id] 유지(slug·숫자 ID 둘 다 받음)
- 인용 칩 사이트 이름은 AI 서비스가 정함. 신호만 보강(og:site_name, WebSite 스키마, manifest, application-name)

## 주의 · 막힌 점
- 운영 DB는 MariaDB 10.11 (MySQL 아님): CAST(... AS JSON) 없음, JSON 필드는 LONGTEXT
- 운영 DB 접속: auto mode에서는 .env를 읽는 tsx 실행이 권한 검사에 거부됨(사유 Undermining Oversight). 기본(매번 확인) 모드로 바꾸면 허용 규칙(settings.local.json의 npx tsx ./prod-env-tmp.mts)으로 실행됨. 임시 스크립트는 작업 후 삭제함
- 이 PC의 mysql 클라이언트는 MariaDB 12.1이라 기본으로 TLS를 요구함 → 터널 접속 시 --skip-ssl 필요
- 로컬 전용 파일(git 밖): zinsight/.db-local/·바탕 화면 prod-rename-*.sql(일괄 치환용, 이제 불필요, 지워도 됨)
- 서치콘솔·GA의 옛 주소(/insight-radar) 기록은 새 주소와 따로 집계됨
- next.config.js의 slug 규칙은 "숫자만이 아닌 경로"만 받음. 숫자 ID를 넣으면 이중 리다이렉트
- dev 서버 실행 중 next typegen·pnpm build 금지. pnpm start 띄운 채 build 하면 route-cache에 옛 CSS 페이지가 남음
- 이 PC에 gh CLI 없음. 배포 상태는 GitHub API(commits/<sha>/status)를 curl로 확인
- 개발 DB의 기존 스키마 차이(organization_invites·organization_submissions)는 손대지 않음

## 핵심 파일
- next.config.js — redirects(옛 주소 301)
- src/lib/legacy-profile-redirect.ts, src/app/insight-radar/[id]/route.ts — 숫자 ID 301
- src/app/(public)/companies/ — 목록·상세, src/app/(links)/companies/[id]/links — 진사이트 카드
- src/app/(public)/magazine/local/[region]/[slug]/page.tsx — 기사 상세(ISR 3600)
- src/components/public/analytics/ArticleTracker.tsx — 기사 안 /companies/ 링크 클릭 GA 이벤트
- src/app/sitemap.ts, src/app/rss.xml/route.ts — 색인 주소

## 확인 방법
- pnpm exec tsc --noEmit (src 오류만 확인)
- curl -sL https://www.zinsight.co.kr/magazine/<slug> | grep -c "insight-radar\|인사이트 레이더" → 0 (캐시 반영 후)
- grep -ri "insight-radar\|인사이트 레이더" (node_modules·.next·.chrome-prof 제외) → next.config.js·legacy-profile-redirect.ts만
