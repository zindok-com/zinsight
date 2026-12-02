# HANDOFF — zinsight
갱신: 2026-12-02 08:03 (KST) · PC: DESKTOP-Q7D07G3 · 브랜치: main · 보관 브랜치: wip/color(다른 PC 로컬)

## 목표
매거진 관리자 미리보기를 공개 기사 화면과 같게 보이게 하기(렌더링 경로 통일). 이어서 리드·클로징 스타일 작업 예정.

## 현재 상태
- 완료·push: 미리보기와 공개 기사 본문을 공용 렌더러로 통일 (0acfc8b)
  - 공용 본문: src/components/magazine/ArticleBody.tsx (공개 페이지 파서·스타일을 그대로 옮김)
  - 미리보기 헤더·썸네일·폭도 공개 페이지 기준. 연관 조직 있으면 xl에서 776px
  - 미리보기 링크 버그 수정: "sponsored" 제목이 href에 붙던 문제, sanitizeHref 미적용
  - 미리보기 링크는 모두 새 탭. 미리보기 전용 파서 MagazineHighlightedText 삭제
  - 확인: 기사 id 48로 1440px에서 글꼴·크기·줄간격·여백·색·폭 일치, 375px는 미리보기 317 vs 공개 327(관리자 main p-3 차이)
  - tsc·pnpm build 통과. 단 모바일 여백(-mx-6) 수정은 build 뒤에 들어감(클래스만 변경, tsc 재통과)
- 이전 인수인계(11-30) 항목: 캐러셀 수정·CMS 피처드 탭 삭제·리다이렉트 고정 규칙 표시는 push됨. 운영 확인은 아래 할 일

## 다음 할 일 (우선순위 순)
1. 0acfc8b 배포 후 운영에서 공개 기사 화면 변화 없는지 확인(본문 구조를 옮기기만 함)
2. 리드·클로징 스타일 작업 — 이제 ArticleBody.tsx 한 곳만 고치면 미리보기에도 반영
3. (확인 필요) 연관 조직 없는 기사는 공개 페이지 xl에서 본문이 1104px까지 넓어짐(코드상 계산, 화면 미확인)
4. 관리자 편집 화면 모바일 가로 넘침 27px — 상단 '애널리틱스' 링크 줄이 원인(기존 문제)
5. 11-30 운영 확인: 301(/magazine/tech-marketing, /insight-radar), CMS 리다이렉트 표·헤드라인 탭, '홈 화면 노출' 건수, id 45·49·51 옛 표기
6. 색 체계 후속: '이렇게 작동합니다' 48px 아이콘 칩, wip/color
7. (사용자) 서치콘솔 sitemap 재제출, 1단계 예시 질문 문구(AiCitationCases.tsx SearchVisual), 네이버 개발자센터 앱 삭제, 문의 메일 환경변수, DB 문구(H14·L17·C12), 대표 결정 C1~C12

## 결정 사항
- 미리보기는 공개 페이지 기준으로 맞춤(사용자) — 미리보기의 "01." 번호·Closing Thoughts 카드·회색 상자는 없앰
- 본문 스타일은 ArticleBody에만 둠. 헤더·썸네일 클래스는 MagazinePostDetail과 MagazineFullPreview에 같은 값으로 복사돼 있으니 함께 수정
- `prose prose-zi`는 typography 플러그인이 없어 효과 없음(남겨 둠)
- 고정 리다이렉트는 src/config/fixed-redirects.json에서 관리, DB로 옮기지 않음
- 옛 /insight-radar 리다이렉트 영구 유지, 라우트 파라미터 [id] 유지
- handoff 커밋은 따로 push하지 않고 작업 커밋과 함께 push (Vercel 빌드 절약)

## 주의 · 막힌 점
- dev 서버 실행 중 next typegen·pnpm build 금지
- dev 서버는 새 Tailwind 임의값 클래스(예: xl:max-w-[824px])를 못 잡을 때가 있음 → dev 서버 재시작
- 이 PC: python은 스토어 스텁(동작 안 함), 파일 일괄 수정은 node 사용. 소스는 CRLF
- tsx 임시 스크립트는 .env를 자동으로 읽지 않음(npx tsx 단독 실행 시 DB 접속 실패)
- 편집 화면에 '자동 임시 보관본' 알림이 뜰 수 있음(열람만 해도 생김). 복구/닫기 누르지 않았음
- 운영 DB는 MariaDB 10.11(CAST AS JSON 없음). mysql 클라이언트 터널 접속 시 --skip-ssl
- CMS 직접 등록 리다이렉트는 /magazine/… 기사 주소에서만 동작
- 개발 DB 기존 스키마 차이(organization_invites·organization_submissions)는 손대지 않음
- 이 PC에 gh CLI 없음

## 핵심 파일
- src/components/magazine/ArticleBody.tsx — 공용 본문 렌더러(파서·블록 스타일·링크 rel)
- src/components/public/magazine/MagazinePostDetail.tsx — 공개 기사 화면
- src/components/admin/magazine/MagazineFullPreview.tsx — 관리자 미리보기
- src/components/admin/magazine/MagazineForm.tsx — 편집 화면(미리보기에 카테고리·지역·조직 여부 전달)
- src/config/fixed-redirects.json — 고정 리다이렉트 목록

## 확인 방법
- pnpm db:tunnel(백그라운드) → npx prisma migrate status로 접속 확인
- pnpm exec tsc --noEmit
- pnpm dev → /admin/magazine/edit/48 '미리보기' 탭과 /magazine/mabellemuse-live-news 비교
- curl -s https://api.github.com/repos/zindok-com/zinsight/commits/<sha>/status → Vercel success
