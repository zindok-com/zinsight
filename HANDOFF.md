# HANDOFF — zinsight
갱신: 2026-11-30 16:45 (KST) · PC: DESKTOP-D7TTIN2 · 브랜치: main · 보관 브랜치: wip/color(로컬)

## 목표
명칭 변경('인사이트 레이더' → '기업 프로필') 마무리와 후속 정리(CMS 잔재, 리다이렉트 가시화).

## 현재 상태
- 완료·운영 배포: 메인 매거진 캐러셀 복제 카드 클릭 불가 수정 (a134fb4) — 원인은 복제 카드의 inert
- 완료: CMS '테크·마케팅 피처드' 탭 삭제(공개 화면에서 안 읽던 값, DB 컬럼 isTechFeatured는 유지), 옛 '테크' 문구 정리 (d3ab58f)
- 완료: 리다이렉트 관리에 '시스템 고정 규칙(읽기 전용)' 12개 표시 (3c3b8c9). 확인: tsc, 로컬 화면, 고정 301 6건. 로컬 프로덕션 빌드·조건부 규칙 호출은 미확인
- d3ab58f·3c3b8c9는 이 인수인계와 함께 push. 배포 결과는 확인 방법의 GitHub API로 확인
- 완료(이전): 운영·개발 DB 옛 명칭 정리, 색 체계 B안(50f8dbb), 명칭·주소 변경(4d4e90c), Next.js 16.4.6(7e2430d)
- 확인함: 운영 메인 메타 타이틀은 정상('진사이트 | AI가 가장 먼저 찾는 기업으로 만듭니다'). 모바일에서 '진사이트'만 보였던 원인은 미확인

## 다음 할 일 (우선순위 순)
1. 이번 배포 후 운영 확인: 301(/magazine/tech-marketing, /insight-radar), CMS 리다이렉트 표·헤드라인 탭 3개
2. '홈 화면 노출' 지정 건수 확인(로컬 화면에서 12건, 운영은 미확인) — 12건 이상이면 지정 안 한 새 기사가 메인 슬라이드에 안 올라옴
3. 운영 기사 캐시 반영 확인: id 45·49·51 본문에 옛 표기 0건인지 (아직 재확인 안 함)
4. 색 체계 후속(확인 필요): '이렇게 작동합니다' 48px 아이콘 칩 미적용, 시안 확정 후 wip/color 이어서
5. (사용자) 서치콘솔 sitemap 재제출, 1단계 예시 질문 문구 확정(AiCitationCases.tsx SearchVisual)
6. (사용자) 네이버 개발자센터 앱 삭제, 문의 메일 환경변수 확인, DB 문구 수정(H14·L17·C12), 대표 결정 C1~C12

## 결정 사항
- 고정 리다이렉트는 src/config/fixed-redirects.json에서 관리 — 이유: 실제 동작(static)과 CMS 표시가 어긋나지 않게. conditional 항목은 설명뿐이라 해당 코드를 바꾸면 함께 수정
- 고정 규칙을 DB로 옮기지 않음 — DB 규칙은 기사 상세 페이지에서만 정확히 일치할 때 읽음
- /magazine/tech-marketing/{slug}(현재 기사 주소), 코드 내부 Radar* 이름, GA radar_profile_click은 유지
- 옛 /insight-radar 리다이렉트는 영구 유지 — 검색 색인·외부 링크·인쇄된 QR
- 운영 DB 문구는 필드 전문을 읽고 문맥별 수정, UPDATE는 id + 원래 값 조건, 1행 아니면 롤백
- handoff 커밋은 따로 push하지 않고 작업 커밋과 함께 push (Vercel 빌드 절약)
- 라우트 파라미터 이름은 [id] 유지(slug·숫자 ID 둘 다)
- 인용 칩 사이트 이름은 AI 서비스가 정함. 신호만 보강(og:site_name, WebSite 스키마, manifest, application-name)

## 주의 · 막힌 점
- CMS에서 직접 등록한 리다이렉트는 /magazine/… 기사 주소에서만 동작. 다른 경로는 저장만 됨
- fixed-redirects.json의 slug 규칙은 "숫자만이 아닌 경로"만 받음. 숫자 ID를 넣으면 이중 리다이렉트
- 운영 DB는 MariaDB 10.11: CAST(... AS JSON) 없음, JSON 필드는 LONGTEXT
- 운영 DB 접속: auto mode에서는 .env를 읽는 tsx 실행이 거부됨. 기본(매번 확인) 모드에서 허용 규칙으로 실행, 임시 스크립트는 삭제
- 이 PC의 mysql 클라이언트(MariaDB 12.1)는 터널 접속 시 --skip-ssl 필요
- dev 서버 실행 중 next typegen·pnpm build 금지
- 이 PC에 gh CLI 없음
- 서치콘솔·GA의 옛 주소 기록은 새 주소와 따로 집계됨
- 개발 DB의 기존 스키마 차이(organization_invites·organization_submissions)는 손대지 않음

## 핵심 파일
- src/config/fixed-redirects.json — 고정 리다이렉트 목록 (next.config.js와 CMS 화면이 읽음)
- src/app/admin/settings/redirects/page.tsx — 리다이렉트 관리 화면
- src/app/admin/magazine/headlines/headline-manager.tsx — 헤드라인 설정
- src/components/public/home/MagazineCarousel.tsx — 메인 매거진 캐러셀
- src/lib/legacy-profile-redirect.ts, src/proxy.ts — 숫자 ID·www 리다이렉트
- src/config/site.ts — 메타 타이틀 등 사이트 문구

## 확인 방법
- pnpm exec tsc --noEmit
- curl -s https://api.github.com/repos/zindok-com/zinsight/commits/<sha>/status → Vercel success
- curl -s -o /dev/null -w '%{http_code} %{redirect_url}' https://www.zinsight.co.kr/insight-radar → 301 /companies
