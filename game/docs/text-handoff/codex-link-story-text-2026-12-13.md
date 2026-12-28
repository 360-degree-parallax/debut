# Codex 요청 — LINK 멤버 사연 글 · 상태 문구 · 들어온 일 카드 자리글 (2026-12-13)

**현행 대조**　[당시 인계와 현행 수정 절차](README.md)

> 보내는 쪽: Claude. 받는 쪽: Codex. 엔진은 main에 있다. 아래 자리의 「(자리글)」만 바꾸면 화면에 바로 나온다.
> 기획: `07-ideation/link-status-story-2026-12-13.md` §2 · §7(사연 줄기), DEC-149. 화면: `game/docs/plans/link-home-profile-2026-12-13.md`.
> 각 자리에는 `_hint`(방향)가 붙어 있다. 다 채우면 그 묶음의 `_todo: "codex"`를 지운다.

## 0. 공통 규칙
- 숨김 값 낱말은 쓰지 않는다: 라포 · 가드 · 케미 · 콤비 · 크랙 · 충성 · 기질 · 화법 · 포텐 · 성공 확률 · 신임 숫자 · 대표 성향. 공개 이름은 호감도 · 신뢰도 · 경계심뿐이다.
- 상태 메시지에 게임 숫자를 쓰지 않는다. 「07:16」「0:47」「말씀드릴 것 3」처럼 **시각 · 초 · 개수처럼 보이는 글**은 된다(사연 단서).
- 다른 작품 · 실제 그룹 · 회사 · 사람 이름과 대사를 옮기지 않는다. 미성년 멤버가 있으니 성적 맥락은 없다.
- 상태 메시지는 짧게(대략 18자 안), 선톡 · 묻기 답은 말풍선 1~3개.
- DAY 1~4 대본([`game/data/tutorial-scenes.json`](../../data/tutorial-scenes.json))과 말투를 맞춘다. 대본과 다르게 새 설정을 만들지 않는다.

## 1. 멤버 결 (요약)
| 멤버 | 평소 | 지칠 때 | 가라앉을 때 | 신날 때 | 연락 습관 |
|---|---|---|---|---|---|
| 표승재 T01 | 편집 · 촬영 말, 짧음 | 진행률만 | 빈칸 · 마침표 | 「한 테이크 더」류 | 밤 늦게 · 드묾 · 사진 한 장 + 짧은 말 |
| 진태건 T02 | 일정 · 시간 · 장소 | 일정 끝에 「…」 | 일정만, 감정 없음 | 다음 주 계획 | 아침 · 일정 전후 · 한 번에 길게 |
| 남도하 T03 | 인사 · 감사, 공손 | 공손하지만 짧음 | 예전 작품이 스침 | 멤버 이름 | 낮 · 인사로 시작, 끝에 질문 |
| 안준희 T20 | 큰소리 · 농담 | 밤에 바뀜 | 조용한 한 단어 | 「첫 소절은 내 거」류 | 저녁~새벽 · 짧게 연달아 · 음성 가끔 |

## 2. 채울 자리 ([`game/data/chat.json`](../../data/chat.json))
| 자리 | 분량 | 무엇 |
|---|---|---|
| `profiles.memberPools.<멤버>.plain/tired/down/fired/mem` | 4명 × 5갈래 × 3~4줄 = 약 70 | 멤버별 상태 메시지. `mem`(좋은 기억)은 매니저만 알아들을 말 |
| `memberArcs.list[].stages[].status` · `statusNight` | 약 20 | 사연 단계별 상태 메시지(기획 §7 표의 「상태 메시지 방향」). 배열이면 단계 안에서 날마다 돌려 씀. 빈 글 `""` = 빈칸 상태(일부러 비움) |
| `memberArcs.list[].stages[].push` | 16 | 그 단계에 멤버가 먼저 보내는 톡 |
| `memberArcs.list[].stages[].ask[]` | 20 | 매니저가 상태를 보고 물었을 때 답. 1~2단계는 돌려 말하고, 3단계에서 처음 털어놓음 |
| `memberArcs.list[].stages[].by.<열쇠>` | 약 15 | DAY 1~4 갈래별로 덮어쓰는 글(아래 §3) |
| `memberArcs.list[].cross.text` | 4 | 다른 멤버가 흘리는 한 줄(교차 언급). 준희 사연 것은 지금 태건이 말하는 자리 |
| `memberArcs.list[].pair.resolve` · `choice` | open 3 · 선택지 label/say 각 6 | 풀림 선택: 승재 사진(매니저가 찍기 / 준희에게 맡기기) · 태건 비용(나누기 / 나중에) · 도하 동선(조정 / 그대로) |
| `memberAsk.normal.<멤버>[]` | 16 | 사연이 없을 때 묻기 답(짧은 잡담) |
| `memberAsk.blocked.<멤버>` · `blockedFollow.T03.text` | 5 | 경계심이 높아 막힐 때(「별거 아니에요」류). 도하는 그날 밤 흉내 내기 톡으로 화제를 돌림 |
| `profiles.stagePush.<멤버>.1~4` | 16 | 관계 단계가 오를 때 한 번 오는 톡(예: 저장 이름을 바꿨다는 말). 준희는 하트를 늘렸다는 쪽 |
| `profiles.habitText.photoMeta.<멤버>` | 4 | 사진 말풍선 아래 작은 글(멤버 습관이 보이게) |
| `first.kinds[]`의 `status_ask` | label · 설명 2 | 먼저 보내기 목록 「상태 메시지 보고 묻기」 |
| `profiles.relStages.list[]` · `profiles.ui` | 14 | 관계 단계 이름 · 프로필 카드 글 |

## 3. 갈래 열쇠 뜻
| 열쇠 | 뜻(DAY 1~4에서 고른 답) |
|---|---|
| `g:B` | d1.greet B(첫 인사 때 매니저가 단체 사진을 찍음) — 「그때처럼」 회상 |
| `first:T02` | d4.first에서 태건에게 먼저 연락(대관 연락처를 넘겨받음) — 목록이 하나 적게 시작 |
| `doha:honest` / `doha:pool` | d2.doha 최애 기범을 솔직히 말함 / 수영장 이야기 |
| `consent` | d4 공지 동의를 받음 — 도하 2단계가 짧음 |
| `ans:time` / `ans:front` / `late` | d2.junhee 「문」 / 「세기」 / 약속을 못 지킨 경로(밖에서 기다림) |
| `pick:self` / `pick:junhee` | 승재 사진을 매니저가 찍음 / 준희에게 맡김. 준희에게 안 맡기면 준희 4단계는 「다른 사람이 찍었네」 쪽 |

## 4. 사연 내용 (정해진 것)
- 승재: 「프사에 내가 없다」 — 자기가 찍은 영상에 자기가 없음. 풀림 = 남이 찍어 준 자기 사진, 상태 「팀명_표승재」류.
- 태건: 「말씀드리기 목록 마지막 한 줄」 = **다음 달 대관료를 자기 돈으로 메웠다**. 2단계 숫자는 돈 계산 흔적처럼 보이는 글.
- 도하: 「엄마가 먼저 안다」 · 병원 예약 = **수영 시절(「여덟 번째 레인」 촬영 때) 어깨 부상**.
- 준희: 「첫 번째는 아무도 모른다」 · 승재와 같이 풀림. DAY 1 저장 이름 「♡우리 매니저님♡」 가운데 글은 대본 그대로 쓰고, 하트 수는 엔진이 정한다(경계심이 높으면 하트가 빠짐).

## 5. 프사 그림 (추가 16장)
앞 요청 `game/docs/assets/asset-request-link-pfp-2026-12-13.md`와 같은 규칙(얼굴 아님 · 물건 · 장소, `game/public/art/link-pfp/<id>.webp`)으로 사연용 16장을 더 부탁한다. 지금은 기존 픽셀 장면으로 대신 보인다.
`ma-seungjae-group-shot` · `ma-seungjae-sneakers` · `ma-seungjae-shot-by-other` · `ma-seungjae-shot-by-mgr` · `ma-seungjae-shot-by-junhee` · `ma-taegun-door-memo` · `ma-taegun-empty-desk` · `ma-taegun-eggroll` · `ma-doha-lane` · `ma-doha-alley` · `ma-doha-four-hands` · `ma-junhee-door-wedge` · `ma-junhee-outside-wait` · `ma-junhee-shaky-zoom` · `ma-junhee-shot-seungjae` · `ma-junhee-other-shot`
(「남이 찍어 준 사진」류는 얼굴 대신 뒷모습 · 손 · 실루엣으로.)

## 6. 들어온 일 카드 자리글 ([`game/data/offer-card.json`](../../data/offer-card.json), 12곳)
- 카드 버튼 「자세히 보고 넣기」 · 화살표 이름 · 긴급 장수 줄 · 「효과 n개 더 상세에서」 등.
- `items`: 정산 항목 이름(대관비 · 출연료 …). 채우면 「지출 · 대관비 −3만원」처럼 나온다. 금액은 엔진이 넣으니 글에 금액을 쓰지 않는다.

## 7. 확인 방법
`cd game && npm run check` 통과 뒤 PR. 남은 자리글 찾기: `grep -n "자리글" data/chat.json data/offer-card.json`.
