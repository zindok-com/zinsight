# HANDOFF — zinsight
갱신: 2026-11-30 01:25 (KST) · PC: DESKTOP-D7TTIN2 · 브랜치: main (push 완료, 이 handoff 커밋만 push 전) · 보관 브랜치: wip/color(로컬 전용)

## 목표
'기업 프로필'(/companies) 명칭 변경 마무리: 운영 DB 콘텐츠의 옛 명칭 정리. 색 보완은 시안 확정 대기.

## 현재 상태
- 완료·운영 배포: 명칭·주소 변경 (4d4e90c). 운영에서 /insight-radar, /zindok, /233, /233/links 모두 301 한 번에 도착·200, sitemap /companies 15건·옛 주소 0건, canonical 새 주소
- 완료·운영 배포: Next.js 16.4.3 → 16.4.6 (7e2430d). GHSA 7건(moderate, 16.4.5에서 수정). 빌드 첫 실행 성공, pnpm audit next 0건
- 완료: 개발 DB 콘텐츠 옛 명칭 정리 7행(기사 id 29·42·43·44·45 content, companies 233 business_summary·core_keywords). 로그 표(visitor_org_logs·aeo_audit_logs)는 과거 기록이라 그대로
- 보관: 색 보완(zi-tint)·manifest·application-name은 로컬 브랜치 wip/color(202a68c). push 금지, 시안 확정 후 다시 작업
- 막힘: 운영 DB 조회가 Claude Code auto mode 권한 검사에 거부됨(.env 주석의 운영 주소를 읽는 tsx 실행). 운영 공개 페이지엔 같은 옛 문구가 남아 있음(진독 프로필 13곳, 기사·지역 목록 9개 페이지)

## 다음 할 일 (우선순위 순)
1. (사용자) 운영 DB 조회 권한 허용 → 대상 행(id·필드·바뀔 문구)·SQL 보고 → "진행" 승인 후 트랜잭션 실행. 규칙은 개발 DB와 동일(문장 단위 조사 보정, /insight-radar → /companies). 적용 후 ISR 때문에 최대 1시간 뒤 반영
2. (사용자) 서치콘솔 sitemap 재제출
3. (사용자) 1단계 예시 질문 문구 확정 — AiCitationCases.tsx SearchVisual
4. 색 보완 시안 확정 후 wip/color 이어서 작업
5. 이전 사용자 할 일: 네이버 개발자센터 앱 삭제, 문의 메일 환경변수 확인, DB 문구 수정(H14·L17·C12), 대표 결정 C1~C12

## 결정 사항
- 옛 /insight-radar 리다이렉트는 영구 유지 — 이유: 검색 색인·외부 링크·인쇄된 QR(/links)
- 라우트 파라미터 이름은 [id] 유지(slug·숫자 ID 둘 다 받음)
- 인용 칩 사이트 이름은 AI 서비스가 정함. 신호만 보강(og:site_name, WebSite 스키마, manifest, application-name)
- '이렇게 작동합니다'는 1회 모션, 무한 반복 금지, 새 라이브러리 없음

## 주의 · 막힌 점
- 서치콘솔·GA의 옛 주소(/insight-radar) 기록은 새 주소와 따로 집계됨(관리자 화면은 새 주소 기준으로 조회)
- next.config.js의 slug 규칙은 "숫자만이 아닌 경로"만 받음. 숫자 ID를 next.config에 넣으면 이중 리다이렉트가 생김
- docs/screenshots/.chrome-prof는 git에 없는 로컬 Chrome 프로필(grep 대상 제외)
- dev 서버 실행 중 next typegen·pnpm build 금지
- 이 PC에 gh CLI 없음. 배포 상태는 GitHub API(commits/<sha>/status)를 curl로 확인
- 개발 DB의 기존 스키마 차이(organization_invites·organization_submissions)는 손대지 않음

## 핵심 파일
- next.config.js — redirects(옛 주소 301)
- src/lib/legacy-profile-redirect.ts, src/app/insight-radar/[id]/route.ts — 숫자 ID 301
- src/app/(public)/companies/ — 목록·상세, src/app/(links)/companies/[id]/links — 진사이트 카드
- src/components/public/company-profile/, src/actions/company-profile-actions.ts — 프로필 컴포넌트·조회
- src/app/sitemap.ts, src/app/rss.xml/route.ts — 색인 주소
- wip/color 브랜치: tailwind.config.ts zi-tint, src/app/manifest.ts — 색·사이트 이름(보관)

## 확인 방법
- pnpm exec tsc --noEmit (src 오류만 확인)
- pnpm build 후 pnpm start -p 3005, curl -sI localhost:3005/insight-radar/233 → 301 /companies/zindok
- grep -ri "insight-radar\|인사이트 레이더" (node_modules·.next·.chrome-prof 제외) → next.config.js·legacy-profile-redirect.ts만
