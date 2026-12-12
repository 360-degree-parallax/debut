# DEBUT 업무 카드·육성·주간 요청 문구 검토안

핸드오프 2번 분야 39칸 중 승인 문구 2A–2E를 뺀 **34칸 초안**이다. 게임 데이터 적용은 Claude 검토 뒤에 진행한다.

[Claude 핸드오프](./codex-placeholders-2026-12-12.md) · [픽스 15칸](./codex-copy-pilot-review-2026-12-12.md) · [준익 DB S11–12](https://github.com/360-degree-parallax/junik-ref/blob/main/source/text-junik.md#L474-L498) · [준익 DB S19](https://github.com/360-degree-parallax/junik-ref/blob/main/source/text-junik.md#L814-L839)

## 검토 문구 34칸

사용자 확정 24칸을 보존했다. W05–07, W09–13, W33–34는 수정안이다.

| 번호 | `game/data/` 파일 | JSON 경로 | 노출 순간 | 검토 문구 |
| --- | --- | --- | --- | --- |
| W01 · 확정 | `hand.json` | `home.paperTag` | 아침 소식·기사 띠 | 단신 |
| W02 · 확정 | `hand.json` | `home.gut.fair` | 업무 성공 전망 · 괜찮을 때 | 이 정도면 해볼 만해. |
| W03 · 확정 | `hand.json` | `home.gut.shaky` | 업무 성공 전망 · 불안할 때 | 될지 좀 불안한데. |
| W04 · 확정 | `raising.json` | `familiarHead.text` | 숙련도 점 표시 · 읽어주기 | 익숙함 |
| W05 · 재검토 | `raising.json` | `familiar.1.text` | 익숙함 · 첫 단계 | 어디서 시작할지는 안다. |
| W06 · 재검토 | `raising.json` | `familiar.2.text` | 익숙함 · 중간 단계 | 이제 순서 안 물어보고 한다. |
| W07 · 재검토 | `raising.json` | `familiar.3.text` | 익숙함 · 마지막 단계 | 손에 익은 만큼 새로 배우는 건 줄었다. |
| W08 · 확정 | `raising.json` | `combo.practice_rest.text` | 연습 뒤 휴식 | 쉬고 나니 다리가 한결 풀렸다. |
| W09 · 재검토 | `raising.json` | `combo.variety_fan.text` | 예능 연습·촬영 뒤 팬 소통 | 카메라 앞에서 있던 일을 팬들한테 풀었다. |
| W10 · 재검토 | `raising.json` | `combo.talk_practice.text` | 대화·식사 뒤 연습 | 연습 끝에 ‘한 번만 더 할까요?’ 했다. |
| W11 · 재검토 | `raising.json` | `combo.report_meeting.text` | 보고 뒤 미팅·조건 협상 | 오전에 적어둔 조건부터 꺼냈다. |
| W12 · 재검토 | `raising.json` | `ui.comboLink.text` | 오전·오후 카드 사이 연결선 | 오전 일정과 연결된 오후 일정 |
| W13 · 재검토 | `raising.json` | `ui.askPin.text` | 주간 요청에 해당하는 카드 핀 | 이번 주 요청에 쓸 수 있는 카드 |
| W14 · 확정 | `raising.json` | `ui.resultsHead.text` | 지난주 요청 결과 제목 | 지난주 요청 결과 |
| W15 · 확정 | `raising.json` | `ui.resultsClose.text` | 결과 확인 버튼 | 확인 |
| W16 · 확정 | `raising.json` | `ui.prev.text` | 카드 목록 이전 버튼 | 이전 페이지 |
| W17 · 확정 | `raising.json` | `ui.next.text` | 카드 목록 다음 버튼 | 다음 페이지 |
| W18 · 확정 | `raising.json` | `ui.dots.text` | 카드 목록 현재 페이지 읽어주기 | `카드 페이지 {n}` |
| W19 · 확정 | `raising.json` | `ui.detail.text` | 카드 상세 열기·읽어주기 | 자세히 보기 |
| W20 · 확정 | `raising.json` | `ui.detailClose.text` | 카드 상세 닫기 | 상세 닫기 |
| W21 · 확정 | `raising.json` | `ui.board.text` | 카드 목록의 이름 | 업무 카드 목록 |
| W22 · 확정 | `asks.json` | `head.text` | 주간 요청 목록 이름 | 이번 주 요청 |
| W23 · 확정 | `asks.json` | `labels.ceo.practice.text` | 대표 · 연습 요청 | `대표의 요청 · 연습 {n}번` |
| W24 · 확정 | `asks.json` | `labels.ceo.variety.text` | 대표 · 예능 요청 | `대표의 요청 · 예능 업무 {n}번` |
| W25 · 확정 | `asks.json` | `labels.ceo.rest.text` | 대표 · 휴식 요청 | `대표의 요청 · 휴식 {n}번` |
| W26 · 확정 | `asks.json` | `labels.member.practice.text` | 멤버 · 연습 요청 | `{이름}의 부탁 · 연습 {n}번` |
| W27 · 확정 | `asks.json` | `labels.member.dance.text` | 멤버 · 댄스 연습 요청 | `{이름}의 부탁 · 댄스 연습 {n}번` |
| W28 · 확정 | `asks.json` | `labels.member.variety.text` | 멤버 · 예능 요청 | `{이름}의 부탁 · 예능 업무 {n}번` |
| W29 · 확정 | `asks.json` | `labels.member.rest.text` | 멤버 · 휴식 요청 | `{이름}의 부탁 · 휴식 {n}번` |
| W30 · 확정 | `asks.json` | `labels.member.talk.text` | 멤버 · 대화 요청 | `{이름}의 부탁 · 대화 {n}번` |
| W31 · 확정 | `asks.json` | `labels.member.meal.text` | 멤버 · 식사 요청 | `{이름}의 부탁 · 같이 밥 먹기 {n}번` |
| W32 · 확정 | `asks.json` | `outcome.reward.member.text` | 멤버 요청 달성 | `{이름} 쪽에서 먼저 고맙다고 했다.` |
| W33 · 재검토 | `asks.json` | `outcome.miss.ceo.text` | 대표 요청 미달성 | 대표가 ‘이건 어디서 밀렸어?’ 하고 물었다. |
| W34 · 재검토 | `asks.json` | `outcome.miss.member.text` | 멤버 요청 미달성 | `{이름} 대답은 짧았다. ‘그럼 됐어요.’` |

## 화면에서 확인할 부분

- 매니저의 감은 ‘이건 되겠는데.’ → W02 → W03 → ‘이건 좀 어렵겠는데.’ 순이다. 카드 실행을 막는 뜻은 담지 않았다.
- 익숙함은 반복해 손에 붙는 정도를 적었다. 익숙한 카드가 성장에 유리하다는 뜻으로 읽히지 않도록 결과 표시와 함께 검토한다.
- 조합은 오후가 성공 이상일 때 붙는다. 현재 카드 판에서는 조합 표시가 공통 배지로 보인다. 승인된 2C와 이번 조합 문구가 결과에 나오는 연결은 적용 전 확인한다. `vocal_stage`의 오후 조건은 카메라 연습이다.
- W09는 예능 연습·촬영 뒤 팬 소통이며 자유 라이브와 영상 편지 양쪽에 맞춰 썼다. W11은 미팅·조건 협상 모두에서 쓸 수 있다.
- W12·W13은 연결선과 요청 핀을 설명하는 읽어주기 문구다. W18의 `{n}`은 이미 현재/전체 형태로 들어온다. 주간 요청은 승인된 보컬 문구와 같은 멤버 말투를 사용하며 이름과 횟수 변수는 그대로 둔다.
