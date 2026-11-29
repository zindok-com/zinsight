# HANDOFF — zinsight
갱신: 2026-11-29 (KST) · PC: DESKTOP-D7TTIN2 · 브랜치: main (origin보다 커밋 2개 앞섬, push 전)

## 목표
'인사이트 레이더' → '기업 프로필'(/companies) 명칭·주소 변경 배포. 메인·기업 등록·제휴 화면 색 보완.

## 현재 상태
- 완료·커밋, push 전: 명칭·주소 변경 (4d4e90c)
  - 라우트 /companies, /companies/[id], /companies/[id]/links. DB 스키마·모델명·GA 이벤트명(radar_profile_click 등)은 그대로
  - 옛 주소 301 영구 유지: next.config.js redirects(목록·slug·/links), 숫자 ID는 src/app/insight-radar/[id]/route.ts(+links)가 DB에서 slug를 찾아 한 번에 이동
  - 로컬 운영 빌드(pnpm build·start)에서 확인: /insight-radar, /insight-radar/zindok, /insight-radar/233, /insight-radar/233/links 모두 301 한 번에 최종 주소 도착, 쿼리 유지, 없는 ID는 404
  - sitemap에 /companies 반영, insight-radar 0건. canonical·og:url·JSON-LD 브레드크럼 새 주소
  - 새 주소의 숫자 ID(/companies/233)는 페이지의 permanentRedirect라 308 (옛 주소 아님, 그대로 둠)
- 완료·커밋 안 함(사용자 확인 대기): 화면 색 보완 + 사이트 이름 신호
  - 섹션 교차 배경 토큰 zi-tint(#eef2f8). 메인: 첫 화면·매거진 tint. 기업 등록·제휴: 첫 화면·진행 안내·진독 안내 줄 tint, 서비스 카드 위 파란 선
  - src/app/manifest.ts(이름 진사이트), layout.tsx applicationName·appleWebApp.title
- 완료·push: '이렇게 작동합니다' 줄바꿈·모션 (e978aa2). 운영 Chrome에서 재생 확인, 사용자 캡처에서도 재생 중

## 다음 할 일 (우선순위 순)
1. (사용자 확인) push 여부, 색 보완 커밋 여부
2. (사용자 확인) DB 콘텐츠의 옛 명칭·주소 정리 여부. 개발 DB 기준: 기사 5건(id 29, 42~45) 본문에 '인사이트 레이더'·/insight-radar, companies id 233(진독)의 core_keywords 등에 '인사이트 레이더'. 옛 링크는 301로 동작함. 운영 DB는 미조회
3. (사용자) 배포 후 서치콘솔 sitemap 재제출
4. (사용자) Next.js 보안 취약점 안내: pnpm build 첫 실행 때 업그레이드 권고(SecurityFatalError)가 나옴, 재실행하면 빌드됨. 업그레이드는 하지 않음
5. (사용자) 1단계 예시 질문 문구 확정 — AiCitationCases.tsx SearchVisual
6. 이전 사용자 할 일: 네이버 개발자센터 앱 삭제, 문의 메일 환경변수 확인, DB 문구 수정(H14·L17·C12), 대표 결정 C1~C12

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
- 개발 DB의 기존 스키마 차이(organization_invites·organization_submissions)는 손대지 않음

## 핵심 파일
- next.config.js — redirects(옛 주소 301)
- src/lib/legacy-profile-redirect.ts, src/app/insight-radar/[id]/route.ts — 숫자 ID 301
- src/app/(public)/companies/ — 목록·상세, src/app/(links)/companies/[id]/links — 진사이트 카드
- src/components/public/company-profile/, src/actions/company-profile-actions.ts — 프로필 컴포넌트·조회
- src/app/sitemap.ts, src/app/rss.xml/route.ts — 색인 주소
- tailwind.config.ts zi-tint, src/app/manifest.ts — 색·사이트 이름(미커밋)

## 확인 방법
- pnpm exec tsc --noEmit (src 오류만 확인)
- pnpm build 후 pnpm start -p 3005, curl -sI localhost:3005/insight-radar/233 → 301 /companies/zindok
- grep -ri "insight-radar\|인사이트 레이더" (node_modules·.next·.chrome-prof 제외) → next.config.js·legacy-profile-redirect.ts만
