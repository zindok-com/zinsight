# HANDOFF — zinsight
갱신: 2026-12-31 18:15 (KST) · PC: DESKTOP-Q7D07G3 · 브랜치: main · 보관 브랜치: wip/color(다른 PC 로컬)

## 목표
사이트 점검(../biz/TASK_사이트점검_1226_zinsight.md) 확정 항목은 배포 완료. 남은 결정이 오면 이어서 반영하고, 진사이트 카드·조직 관리 운영 확인을 마무리한다.

## 현재 상태
- 완료(미배포, fix/hide-empty-regions): 공개 기사가 없는 지역은 머리글 메뉴에서 숨김(운영의 전북). 조건은 src/lib/site.ts LOCAL_POST_WHERE, 기사를 저장하면 전체 화면 캐시를 갱신
- 완료·push: 같은 파일명으로 다시 올린 이미지가 옛것으로 보이던 문제 — 새 이미지에 Cache-Control no-cache, 보관함 미리보기 주소에 올린 시각, 올린 직후 브라우저 캐시 갱신(refreshCachedImage). 기존 파일에는 캐시 규칙이 없음
- 완료·push: 공개 화면 개편 — 메인 본문 3단(주요 기사·톱기사·기업 프로필)+최신 기사 9건, 제목 고딕(명조는 로고 font-brand와 기본 카드만), 기사 제목 38px·본문 18px. 헤더는 두 줄형 확정·구현(메뉴는 항상 로고 아래, 두 줄 함께 고정. 매거진 보조 메뉴 삭제). 메뉴 문구는 src/config/navigation.ts getMainMenu 한 곳, 문구 확정(전체 기사·지역 짧은 이름·기업 프로필, 사용자 12-31)
- 완료·push: 관리자 기사 편집 > 미리보기에 PDF로 저장 버튼 — 브라우저 인쇄 창 방식(src/lib/print-element.ts printElement), 동영상은 링크로 바뀜. 미리보기 날짜를 발행일 기준으로 변경
- 완료·push: 사이트 점검 확정 항목 D1·C1·A5·A7·B2·D2 (a54d27b, 15919c7, a4e33ba, 1d2d2b7, 6e48b4a, 637319b) — 12-28 운영 DB와 공개 화면 30곳에서 반영 확인
  - 기사 표시는 magazine_posts.disclosure (none·ad·sponsored·partner·operator·client). 문구는 site.ts disclosureLabels, 목록은 DisclosureBadge(광고·협찬만), 본문은 DisclosureNotice(전부, operator·client는 안내 문장). 고객사 문구에서 "기사 대가는 받지 않았습니다"는 뺌(사용자 12-28). 관리자 기사 편집 > 기사 표시에서 고름. isPaid는 저장할 때 따라 맞춤(광고·협찬만 true)
  - operator 기사는 진사이트 소식(/magazine/news)에도 나옴. 메인 톱기사 = 홈 노출 기사 중 매거진 대표 기사(isPortalFeatured)
  - 1년 지난 문의(inquiries·consulting_requests)는 Vercel Cron이 매일 03시(KST) 삭제: vercel.json, /api/cron/cleanup. CRON_SECRET은 선택
  - AEO 진단 코드 삭제. aeo_audit_logs 표는 남겨 둠. 리포트 신청 2건(2026-05-14)이 지워지는 2027-05 뒤 개인정보처리방침의 AEO 항목(제2·3조) 삭제
  - 남은 것: A2(수정 안 함)·A4(사업단 시작 연도), B1(보류), Zindok/ZINDOK 표기(대기), 약관·방침 전문가 검토
- 완료·push: 사이트 점검 A1·A3·A6·B3·B4 (8e3bc31, 12b2792) — 원본은 ../biz/TASK_사이트점검_1226_zinsight.md. 메인 기업 소개는 한 줄 소개가 비면 개요 첫 문장, 클로징 첫 줄 전체가 굵은 글씨(60자 이하)면 소제목(h3)
  - 운영 프로필 문구 3행은 마이그레이션 20261227100000으로 수정(예전 값일 때만 바뀜)
- 완료·push: 관리자 로그인·세션 강화 — 로그아웃, 다른 기기 모두 로그아웃, OTP 등록 필수, 시도 제한 DB 집계(auth_rate_limits), 마이그레이션 20261225140000(개발 DB 적용됨)
  - 세션 확인은 src/lib/admin-auth.ts: 액션은 requireAdmin, 화면은 requireAdminPage. 새 관리자 화면에도 넣을 것
  - 배포하면 모든 관리자가 한 번 다시 로그인. OTP를 잃어버리면 scripts/reset-2fa.ts
- 완료·push: 문구 정리 (94d1d9c) — 약관·개인정보처리방침 개정(시행일 2027-01-04), 공개 화면·등록 신청서·관리자 문구 통일. 남은 항목은 docs/copy-audit-2026-12-25.md 맨 위
- 완료: 진사이트 카드 등록 방식 (e9a0b07, 6c3d94c, dee5dfb) — 'QR 연결 관리'를 '진사이트 카드 관리'(/admin/cards)로 개편. 등록한 회사만 목록에 나오고 비공개로 시작, 공개해야 /companies/{slug}/links가 열림
  - 미등록·비공개면 카드 주소와 카드용 QR(/go)이 기업 프로필로 임시 이동. 관리자는 /links/preview에서 미리보기 (theme 값 없이 열면 저장된 설정)
  - companies에 card_registered_at·card_enabled 추가. 배포 때 ittech·zindok 2곳만 등록·공개로 시작(마이그레이션 20261225130000)
- 완료: 카드 보완 (809875b, 43ea323) — 고객 링크를 프로필 버튼보다 위로, 컬러 블록 소개문 19px, 소개문 4줄까지, 연락처 버튼 문구 회사별 설정(card_lead_label)
- 완료: 메인을 언론사형 지면으로 개편 (5603579) — 톱기사·주요 기사·최신 기사·지역 지면·기업 프로필(HomeFrontPage). 슬로건과 '이렇게 작동합니다'는 /about으로 이동
  - 톱기사·주요 기사는 관리자 헤드라인 설정(홈 노출)을 그대로 따름
- 완료: CMS 점검·수정 (8336a9c, e65cfdf, 97dda49, 11ebf03, 262f65c) — 기사 편집 임시저장·모바일 넘침, 대시보드 '처리할 일', 매거진 발행일순, 검색 관제 0% 오표시, 리포트 신청 완료 처리
- 완료·push: 테마 카드 개선 (8fc578c) — 관제 화면·컬러 블록의 머리·사진을 낮춰 375×660에서 기사 2건이 하단 버튼에 안 가림, 진입·누름 애니메이션(CSS만, 동작 줄이기 설정이면 꺼짐)
  - 공개 기사가 3건 이상이면 모든 테마에 '기사 N건 모두 보기' → 프로필 #activity (통계 키 articles)
- 완료·push: 조직 관리 화면 구조 정리 (dd599f3) — 탭 5개(프로필 편집·카드 편집·프로필 통계·카드 통계·받은 연락처), 공통 머리글 OrgAdminHeader
  - 프로필 편집은 섹션 4개(기본 정보·소개·영상/채널·문의/기사, 주소 ?section=), 입력값 하나·저장 한 번. 카드 링크·디자인은 /admin/companies/{id}/card로 분리
  - 저장하지 않고 이동하면 확인창(use-unsaved-guard, 브라우저 뒤로 가기는 못 막음), 형식이 틀려 비워진 칸은 저장 때 알림
- 완료·push: 진사이트 카드 디자인 테마 (04e9874) — 관제 화면(night)·컬러 블록(block)·타임라인(timeline) + 기본
  - companies에 card_theme·card_color·card_color_sub·card_logo_url 추가(마이그레이션 20261224100000, 개발 DB 적용됨, 운영은 Vercel 빌드 때 적용)
  - 관리자 조직 관리 > 카드 편집 > 디자인에서 선택·미리보기·저장. 미리보기 주소 /companies/{slug}/links/preview는 관리자만(운영 빌드에서 404 확인)
  - 운영은 아이티테크에 관제 화면 적용됨(12-24 확인), 이피브·나리보는 미확인. 개발 DB만 ittech·epeav·narrivo에 테마·로고를 넣어 둠
  - next.config.js CSP frame-src에 'self' 추가(관리자 미리보기 iframe용)
- 완료·push: 지역 없는 지역 카테고리 기사의 프로필 링크 깨짐 수정 (99d334f)
- 완료·push: AEO 검증용 조직 데이터 내보내기 (eb7b9ae)
  - GET /admin/companies/aeo-export?format=csv|json[&id=] — 관리자 전용, DB 조회만
  - CSV 앞 8열 = aeo-check data/orgs.csv 순서, JSON = 프로필 사실·공식 채널·공개 기사(문의 이메일·전화·통계 제외)
  - 버튼: 조직 관리 목록 'AEO용 CSV·JSON', 조직 관리 화면 머리글 'AEO 데이터'(그 조직 JSON)
- 완료·push: 조직·기사 애널리틱스의 AEO 콘텐츠 준비도 지수 섹션 제거 (e39cf9c) — 자체 점수라 성과 지표로 못 씀. AeoAnswerIndexSection 삭제, 화면 열 때 돌던 감사 실행 제거. aeo-actions는 공개 AEO 리드 배너가 써서 유지
- 완료·push: AGENTS.md 5절 aeo-check 협업 규칙 (0f49889)
- 완료·push: 통합 리포트 검색 수치 정확도·상세도 (878b243, bd4ffff)
  - 기사별 GSC는 articlePagesScope([slug]) 정확 주소 — 옛 /magazine/{slug}·www 없는 주소까지 합침(진독 기사 185 = 3개 주소 합)
  - 페이지별 성과 표: 프로필 행·기사 합계·전체 합계(= 상단 '구글 검색 노출'), 클릭률·평균 순위
  - 2쪽 '수치 읽는 법': 조회 vs 노출, 검색 클릭 vs GA4 구글 유입, 이미지 검색 노출(합계 제외), 검색어 공개 비율, 집계 기간, 누적은 구글 16개월 보관
  - getPagePerformance에 searchType('web'|'image'), rowLimit 1000
  - 인쇄 모의 측정(진독 누적): 1쪽 979px·2쪽 1020px / A4 가용 약 1032px
- 완료·push: CMS 리포트 점검 (2e63dd3) — 프로필 GA4·GSC를 프로필 경로 정확 일치로(page-scope.ts profilePageScope), 리포트 생성 빈 인쇄 수정, 스냅샷 뷰어 필드 오류 수정
- 완료·확인: 운영 패스키 — Vercel WEBAUTHN_RP_ID 추가·재배포 후 등록·로그인 정상(사용자 확인)
- 완료(aeo-check 쪽, 커밋 없음 — aeo-check는 git 아님): COLLAB.md 요청 게시판 1·2번 처리
  - 3번 표에 2026-11-02~12-03 SEO·AEO 배포 17줄 기록(12월은 push 시각 확인, 11월은 커밋일 추정)
  - orgs.csv 등록일·첫 기사일: zindok 08-14·05-20, crewvation 09-07·09-07, daelim-college 11-16·11-16(운영 DB로 확정)

- 완료: aeo-check 요청 게시판의 파트너 9곳 첫 기사일 회신(COLLAB.md 4번, 12-28)
- 완료(조사만): 뉴데이 색인 — 프로필 1·기사 3 모두 200, sitemap 포함, noindex 없음, canonical 정상, 서로 링크됨. 사이트 쪽 막힘은 없음. 실제 색인은 서치콘솔에서 사용자 확인
- 배포 완료·운영 확인(2026-12-28): 기사 표시 2차 정리 (커밋 3e1e146·a4fef3a·419b369·c321db5)
  - 고객사·협찬 문구 변경, 매거진 영문 표기 한글화, 숨긴 sponsorshipPolicy도 새 기준(showEditorial은 false 유지)
  - 운영 데이터(마이그레이션 20261228210000, 1·3·5·1·1행): 한일교류포럼 기사 안양 지면 이동(옛 주소 301), 협력 기관 표시 3건, 대가 없는 기사 5건 링크 sponsored 제거, 이피브 파트너십 문장 삭제, 이종섭 소개
  - 돈을 받은 곳은 뉴데이뿐(사용자 12-28). 관리자 통계의 한일교류포럼 기사 검색 수치는 새 주소 기준이라 처음부터 다시 쌓임
- 배포 완료·운영 확인(2026-12-28, 프로필·카드·메인 200, 켠 회사 0곳): 공식 채널 소식 (커밋 ea64707·f7331e9·d04f009) — 원본은 ../biz/TASK_채널모아보기_zinsight.md
  - 블로그 RSS·유튜브 피드는 매일 04시(KST) Vercel Cron이 갱신(/api/cron/channel-news), 실패하면 저장된 글 유지. 인스타그램은 관리자가 게시물 주소를 넣음
  - 관리자: 프로필 편집 > 채널·문의 > 공식 채널 소식에서 채널별 켜기·지금 갱신·글 숨기기(즉시 반영). 기본은 전부 꺼짐이라 배포만으로 화면이 바뀌지 않음
  - 프로필은 채널당 3개(#channel-news), 카드는 채널당 최신 1개씩 최대 2개. 카드 통계 키는 news:{채널 id}, news(모두 보기)
  - 운영에 CRON_SECRET이 없어 갱신 주소가 인증 없이 열림(12시간 제한으로 반복 호출 영향은 작음). Vercel에 넣으면 자동으로 확인함
  - 채널 주소를 다른 채널로 바꾸면 저장된 글을 지우고 소식을 끔
  - 마이그레이션 20261228200000: 개발 DB 적용됨, 운영은 배포 때 자동 적용. 개발 DB는 주원솔루션즈 2개 채널만 켜 둠

## 다음 할 일 (우선순위 순)
- (사용자) 주원솔루션즈에 공식 채널 확인을 받고 운영 관리자에서 켜기 → 켠 날 ../aeo-check/COLLAB.md 3번 표에 기록
- 네이버 RSS·유튜브 피드 이용 약관은 공식 문서로 확인하지 못함. 운영에서 켜기 전에 확인
- (사용자) 약관·방침 전문가 검토 맡길 곳. 약관은 7일 전 게시라 12-29부터 내용을 고치면 시행일(2027-01-04)도 미뤄야 함
- (사용자) Vercel Cron Jobs에서 문의 자동 삭제가 도는지, 운영 관리자 기사 편집의 '기사 표시'가 보이는지 확인
- (사용자) A4 대림대 사업단 시작 연도, 영문 표기(Zindok/ZINDOK) 사업자등록증 확인 → 답이 오면 반영
- (선택) 이피브 기사(링크 2개)·대림대 기사 2건(1개씩) 본문에 직접 지정한 rel="sponsored"가 남아 있음. 대가 없는 기사라 일반 링크로 바꿀지 결정. 이종섭 작성자 소개에도 옛 표현("AI 기반 B2B 인텔리전스 미디어 플랫폼")이 있음
- (제안) CMS에 기업 등록·제휴 문의(inquiries) 내역 화면이 없음
0. (사용자) 운영에서 확인: 조직 관리 > 프로필 편집·카드 편집 탭(로그인 필요해 에이전트가 못 봄), 실제 휴대폰에서 카드 애니메이션
   운영 관리자 카드 편집 > 디자인에서 이피브=컬러 블록(#00A74A·#118142), 나리보=타임라인(#FF835F·#D57DE8) 적용한 뒤 카드 관리에서 등록·공개해야 카드가 열림. 기업 확인과 투명 배경 로고 원본을 먼저 받는 것을 권장
1. 운영에서 통합 리포트 실제 인쇄(PDF)가 2쪽에 맞는지 확인 (기사·카드 링크 많은 조직은 3쪽 가능)
2. SEO·AEO 영향 배포 시 같은 날 ../aeo-check/COLLAB.md 3번 표에 기록, 작업 시작 때 4번 요청 게시판 확인 (AGENTS.md 5절)
3. 후속 후보: 기사 개별 애널리틱스 GSC는 아직 slug 포함 조건(analytics-actions getPagePerformance(post.slug)), slug를 바꾼 조직의 옛 slug 경로(예: daelim-uc)는 프로필 수치에서 빠짐
4. 메타 후속 후보: foundingDate ISO 8601(지금 "2024. 4. 1" 형식), postalCode 없음 경고, subjectOf 기사 image·author 없음, OG 이미지 전 조직 공통 아이콘
5. 운영 확인 남은 것: 클로징 강조 켜고 실제 저장 → 공개 반영, 연관 조직 없는 기사 xl 본문 폭(1104px 추정), 301(/magazine/tech-marketing, /insight-radar)
6. 색 체계 후속: '이렇게 작동합니다' 48px 아이콘 칩, wip/color
7. (사용자) 서치콘솔 sitemap 재제출, 1단계 예시 질문 문구(AiCitationCases.tsx SearchVisual), 네이버 개발자센터 앱 삭제, 문의 알림 메일이 실제로 오는지 확인(Resend 키는 운영에 있음, 사용자 12-28), DB 문구(H14·L17·C12), 대표 결정 C1~C12

## 결정 사항
- 기사 표시 기준: 비용을 받음=광고, 제품·서비스를 받음=협찬, 대가 없음=표시 없음, 대가 없는 지산학 협력 기관=협력 기관, 진독이 당사자이거나 마케팅 고객사면 그 관계를 표시 (사용자 12-27·12-28)
- 카드는 유료 상품이라 등록한 회사만 공개 (사용자 12-25) — 해제·비공개여도 인쇄된 QR은 프로필로 이어지게 둔다
- 연락처 버튼 문구를 바꿔도 접수 창 제목·동의문·통계 이름은 '연락처 남기기' 유지 — 이유: 개인정보 안내와 맞춤
- 카드 기사는 최신 2건 유지, 3건 이상이면 '모두 보기' 링크 (사용자 12-24)
- 기본 카드(진독)는 디자인 그대로, 애니메이션은 테마 카드에만 — 이유: 기본 테마는 진독 것으로 유지(사용자 12-24)
- 사이트 슬로건은 "AI가 찾을 수 있는 기업 정보를 만듭니다" (사용자 12-27, 이전 결정 대체)
- CMS에 AEO 측정 기능(질문·기록·판정 화면)은 아직 만들지 않음 — 이유: 질문 세트·판정 기준이 v0.1로 계속 바뀜. 기준 확정·여러 사람 입력·진단 상품 판매·여러 PC 사용 중 하나가 생기면 aeo-check docs/schema.md 초안으로 개발 (12-16 논의)
- 통합 리포트는 2쪽 유지, 검색 수치 차이는 리포트 안에서 설명 (사용자 12-16)
- 명칭은 "기업 프로필" 유지(사용자 12-03)
- 리드 위치는 썸네일 아래 유지(사용자 12-02)
- 클로징 강조 플래그는 DB 컬럼 대신 content JSON — 이유: 마이그레이션 불필요
- 본문 스타일은 ArticleBody에만. 헤더·썸네일 클래스는 MagazinePostDetail·MagazineFullPreview에 같은 값으로 복사돼 있으니 함께 수정
- 고정 리다이렉트는 src/config/fixed-redirects.json에서 관리
- handoff 커밋은 따로 push하지 않고 작업 커밋과 함께 push (Vercel 빌드 절약)

## 주의 · 막힌 점
- 문의 자동 삭제는 DB만 지움. 알림 메일을 받은 메일함은 1년 뒤 직접 삭제해야 방침과 맞음
- 이미 적용된 마이그레이션 파일은 고치지 말고 새로 추가. 운영 데이터 수정도 값이 예전 그대로일 때만 바뀌는 마이그레이션으로 하고, 배포 전에 사용자 승인
- 카드 테마 미확인: 문의 버튼·영상·카드형 링크가 있는 기업의 테마 카드, 명암비 전체 재점검(보정 규칙 바꾼 뒤), 로고 보관함 선택
- 조직 편집 개편 후 미확인: 로고 파일 업로드, 보관함 선택. 저장 안 한 변경 확인창은 브라우저 뒤로 가기를 못 막음
- docs/card-theme-samples.html은 기업 이미지가 든 시안이라 커밋하지 않음(로컬에만)
- 운영 DB 조회(12-17~): ssh -N ncp-db 터널(로컬 23306) + .env.local의 PROD_READONLY_DATABASE_URL(조회 전용 계정). 이 값의 호스트는 터널이 아니라서 접속할 때 호스트만 127.0.0.1:23306으로 바꿔 씀. env 파일 내용 읽기는 권한 규칙으로 막힘
- 개발 DB(zinsight-db 터널, MariaDB 10.6)는 예전 운영 사본으로 보임(추정): 조직 번호가 운영과 같음. 단 daelim-college처럼 사본 이후 생긴 조직은 없음
- 조직 235번은 8월에 '대림대학교'(daelim-uc)였다가 부트캠프 사업단(daelim-university-bootcamp)으로 바뀐 조직. 측정 대상 daelim-college와 다름
- main이 아닌 브랜치를 push하면 Vercel 미리보기 빌드도 migrate deploy를 돌릴 수 있음(어느 DB인지 미확인). 마이그레이션이 있는 브랜치는 승인 전에 push하지 않음
- dev 서버 실행 중 next typegen·pnpm build 금지 (멈춘 뒤 build, 끝나면 preview_start zinsight-dev)
- 이 PC: python은 스토어 스텁, 파일 일괄 수정은 node. 소스는 CRLF. tsx 미설치(.ts 임시 실행은 node --experimental-strip-types, 패키지는 createRequire로 불러옴). gh CLI 없음
- GA4 조회는 운영 호스트만 센다(withProductionHost) → 개발 서버 화면 수치 = 운영 방문 수치
- 개발 DB 임시 조회: node --env-file=.env --env-file-if-exists=.env.local 로 mariadb 드라이버(@prisma/adapter-mariadb 의존성) 직접 사용
- 운영 DB는 CAST AS JSON 없음. mysql 클라이언트 터널 접속 시 --skip-ssl
- 개발 DB 기존 스키마 차이(organization_invites·organization_submissions)는 손대지 않음
- aeo-check 폴더는 고객 자료라 이 저장소에 복사하지 않음(위치만 안내)

## 핵심 파일
- src/lib/channel-news.ts(피드 해석·표시 개수) · channel-news-store.ts(갱신·조회) · src/app/admin/companies/[id]/ChannelNewsManager.tsx — 공식 채널 소식
- src/app/admin/cards/ · src/actions/admin/org-card-actions.ts — 카드 등록·공개, QR 연결 화면
- src/lib/card-theme.ts · src/components/public/company-profile/links/ThemedLinkPage.tsx · card-themes.module.css — 카드 테마(색·명암비 자동 보정, 배치, 스타일)
- src/lib/analytics/page-scope.ts — GA4·GSC 조회 범위(프로필 정확 경로, 기사 정규식)
- src/lib/analytics/gsc-client.ts — getPagePerformance(searchType, rowLimit 1000), getSearchQueries
- src/actions/admin/org-combined-report-actions.ts · src/app/admin/companies/[id]/analytics/report/page.tsx — 조직 통합 리포트
- src/app/admin/companies/aeo-export/route.ts — AEO 검증용 조직 데이터 내보내기
- src/app/admin/companies/[id]/OrgAdminHeader.tsx · OrgAdminTabs.tsx — 조직 관리 공통 머리글·탭
- src/app/admin/companies/[id]/CompanyEditClient.tsx · _edit/ — 프로필 편집(org-form.ts가 입력값·저장값), card/ — 카드 편집
- src/hooks/use-unsaved-guard.ts — 저장 안 한 변경 확인창
- src/lib/org-link-page.ts · link-page-parts.tsx(moreArticlesLink) — 카드 데이터, 모두 보기 링크
- src/components/admin/analytics/ReportExportModal.tsx · src/app/admin/analytics/reports/[id]/ReportSnapshotViewer.tsx — 스냅샷 리포트
- src/components/magazine/ArticleBody.tsx — 공용 본문 렌더러
- .agents/AGENTS.md — 에이전트 규칙(5절 aeo-check 협업)
- ../aeo-check/COLLAB.md — aeo-check와의 변경 기록·요청 게시판

## 확인 방법
- pnpm db:tunnel(백그라운드) → 개발 DB 접속
- pnpm exec tsc --noEmit / dev 서버 멈춘 뒤 pnpm build
- pnpm dev → /companies/{slug}/links/preview?theme=night|block|timeline (개발은 로그인 없이 열림, 비공개 카드도 보임. 기사 3건 예: yesnet, 2건: zindok), /admin/companies/233/analytics/report?period=all (진독 통합 리포트), /admin/companies/aeo-export?format=json&id=235
- 커밋 배포 시각: git reflog show refs/remotes/origin/main (이 PC에서 push한 것만)
