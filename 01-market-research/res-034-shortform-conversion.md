# RES-034 | 숏폼 → 유료 외부 서비스 전환

노출 600만 회와 클릭 27만 5천 회는 유입 단계의 관측값이다. 결제 전환을 구하려면 같은 캠페인의 구매 데이터가 필요하다. [TikTok 캠페인 기록](https://ads.tiktok.com/business/en/inspiration/genify-studio-vietnam-229?redirected=1) · [추가 대조표](../02-reference/source-followup.md)

[당시 검증표](res-034-verification.md) · [RES-034 관측 29행 · 근거 위치와 대조 범위](../02-reference/observation-audit.csv)

2026-12-10 KST · 담당 Codex · 사용자/Claude 배정 번호. 관련: RES-021/027 및 013; RES-019=포니, RES-020=반실사 미형 인스타 IP(Claude 브랜치). 신규 번호 발급 없음.
## TL;DR
30개 경로/28개 프로젝트·서비스 단위(밍아이코어, Lore Olympus 각 2경로). 6개 카테고리 각 5건. 단, 30건의 실측 전환 사례가 아니다. 공식 목적지/상품과 실제 전환 공개 여부를 구분. 가장 인접한 AI 드라마/챗·Patreon 사례 대부분에 클릭·구매 분모가 없다. 유료 광고 사례는 실제 설치·구매 비용 비교가 공개되지만 DEBUT의 자연 유입 전환에 일반화 금지.
## 연구질문·방법
공개 웹 검색: creator linktree Patreon/Instagram webcomic, CLIFF extended cut, AI character chat, TikTok for Business game installs, ReelShort Moloco, official merch stores. 검색 결과 및 공개 페이지 방문, 결제/로그인 없음. 공식 상품/채널 링크 A, 제3자 B, 익명/간접 C. A라도 홍보 데이터는 독립 검증 아님. 사례 중 IG→연재·챗→결제, 선택형 광고는 직접 연결/금액이 검증되지 않은 대조·후보를 포함. 표본 30경로/30 목표, 직접 관측 전환 수치가 있는 사례 7개(광고 5, 익명 광고 1, CarynAI 초기 매출 보도 1; 이 마지막은 전환율 아님). 나머지는 경로/상품 또는 후보 확인; 30개 정량 전환 목표 미충족.
## 데이터
[data/res-034-shortform-conversion.csv](data/res-034-shortform-conversion.csv)
| 범주 | 사례 | 관측된 방식 |
|---|---|---|
| 웹툰→연재 | Heartstopper, Lore Olympus, Cursed Princess Club, Marionetta, tartkwi | 공개 서사→선공개/상품, 일부는 역방향 링크만 관측 |
| 숏드라마 | 밍아이코어, RIMO, Blank Space, ReelShort, 익명 앱 | 무료 회차→유료, 확장판, 광고/구매 병행. 밍아이코어 5편 무료 |
| 캐릭터→챗 | 밍아이코어/Melloy, muuo:23, Kuki, CarynAI, Meta AI Studio | 캐릭터 중심 접근, 챗 연결; Meta는 플랫폼 내부·결제 미확인 대조군 |
| 크리에이터 멤버십 | Michi, Sarah Andersen, PALtae, KawaAI, sin.milk | 보너스 장면, 멤버십, 음원, 선공개 |
| 게임 광고 | Snake.io, Genify, HOMA, Niantic, Dragon City | 실제 플레이를 보여주고 설치/행동/구매 최적화; 선택형 광고 효과 자체는 미검증 |
| SNS IP→굿즈 | Pusheen, Chibird, Liz Climo, Lore Olympus merch | 반복 상징/캐릭터→상품, 실제 SNS 귀속 매출 미확인 |
### 수치가 공개된 대조군
- Snake.io: 미국 2주 설치 +67%, 최고 click→install 52% (평균 아님).
- Genify: 6M 노출/275K 클릭/61K 설치; 출처 CVR 30.85%의 분모는 불명확. 단순 클릭/노출 4.58%는 전체 수치가 동일 모집단일 때만 유효; 구매로 전환하지 않음.
- HOMA: TikTok 6개월 250만 설치, TTCC CPI -55%, 구매당 비용 -50% vs 다른 광고.
- Niantic: 광고 전환 증분 연구에서 설치 +35%, 주요 인게임 행동 평균 +26%. 단순 조회→구매 비율이 아님.
- Dragon City: 이전 캠페인 대비 CPA -59%, CPI -65%.
- 익명 숏드라마 앱: 히트작 공개 달 유료 구독 매출 +300%, 유료 전환 +40% (대행사 자료; 분모·캠페인·인과 확인 불가).
- CarynAI: 2023년 출시 초기 $71,610, 1,000명 초과 이용 보도, $1/min. 실제 인간 인플루언서 기반/성인 지향이라 직접 비교 불가.
- ReelShort: IAP+IAA 신호 활용 자체 확인; 일반 유기적 퍼널 수치 없음.
## 대조·반례
밍아이코어의 외부 플랫폼 등록이 곧 판매가 아니다. Cursed Princess Club/Marionetta는 SNS와 연재 연결만 확인. Meta는 외부 이동 없는 대안. 일부 크리에이터는 유료 링크가 있지만 판매량 비공개. 광고 성공 사례는 플랫폼 선정 편향, 타깃/국가/비용 다름. 성공·실패를 비교하려면 동일 유입 채널·동일 기간의 실패 데이터와 실제 지출 필요. 공개 자료에서 확보되지 않음.
## 3C/Fit/Why not yet
Customer: 영상에서 느낀 재미가 이어지는 다음 장면/캐릭터 경험. Competitor: 플랫폼은 즉시 재생·무료 회차와 회원제를 제공, 게임 광고는 실제 게임을 보여준다. Company: 동일 장면 에셋으로 웹에서 선택 결과를 제공할 수 있다는 후보 강점. Fit 불명: 영상 시청자가 플레이 의향이 있는지, 외부 이동/가입 부담, 가격, 2.5D 반응. Why not yet: 유입 채널이 플랫폼 안에 머물게 하며, 게임 전환은 별도 의도·UX가 필요. 경쟁자 부재는 수요 보장이 아니다.
## So what / 선택
ADOPT 후보: 광고와 제품 내용 일치, 영상의 구체적 다음 장면을 랜딩 초반에 회수, 링크 목적지 명시. MODIFY: 무료 공식 서사와 유료 외전은 실험 후 결정. HOLD: 대화 재화, 광고모델, 굿즈, 실제 결제 전환 수치. REJECT: 조회수 기반 매출 역산, 투표 댓글을 구매 수요로 취급.
## Gate A 실험(계획)
15편: 위기 선택4, 관계4, 일상3, 개인 티저3, 그룹1(기존 RES-026). UTM content_id/channel/creative_type; 채널과 기존/신규 방문 분리. A/B는 같은 영상/같은 랜딩에서 CTA만 변경: A 일반 게임 시작, B 영상 사건의 선택 결과 보기. 실제 구현된 무료 체험에서만 약속. 주지표=고유 랜딩 방문 대비 최초 의미 선택 성공률; 추가=도달 대비 방문(플랫폼 분모 따로), 가입, D1, 이름 기억, 구매 의향(실결제와 구분). 가드레일=로딩 오류/이탈, 제목-실제 경험 불일치 신고. 계획 가정 기준 40%→50% +10%p, 양측 α=.05/power .8 약 388명/군(근사), 7일 이상 동일 배정, 미달은 탐색. 가격 비교는 실제 결제 준비 후 별도(방문자당 기여이익·환불률, 동일 가격·가치 명시).
## 한계
SNS 원문 게시물 일부 접근 제한, 전환 분모·비용 대부분 비공개, 일부 2차 또는 역방향 링크. 30 사례 중 두 프로젝트의 복수 경로를 중복 인원으로 세지 않음. 게임 선택형 광고 자체 성과 확보 못 함; TikTok Story Selection 기능은 존재하지만 참여용이며 수익성 증거 아님(https://ads.tiktok.com/resources/help/article/about-interactive-add-on-story-selection). 실제 실험 미실행.
## 출처
CSV의 URL 전부. TikTok/Meta 공식 홍보 문서는 방법 참고로만. 2026-12-10 조회 스냅샷. planning의 Fit/Why not yet 및 experiment-rules 적용.
