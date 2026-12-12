# DEBUT 업무 카드·육성·주간 요청 문구 검토안

핸드오프 2번 분야 39칸 중 승인 문구 2A–2E를 뺀 **34칸 초안**이다. 게임 데이터 적용은 Claude 검토 뒤에 진행한다.

[Claude 핸드오프](./codex-placeholders-2026-12-12.md) · [픽스 15칸](./codex-copy-pilot-review-2026-12-12.md) · [준익 DB S11–12](https://github.com/360-degree-parallax/junik-ref/blob/main/source/text-junik.md#L474-L498) · [준익 DB S19](https://github.com/360-degree-parallax/junik-ref/blob/main/source/text-junik.md#L814-L839)

## 검토 문구 34칸

사용자 확정 24칸을 보존했다. W04–07, W09–10, W12–13, W33–34의 아래 문구는 반려 이력이다.

| 번호 | `game/data/` 파일 | JSON 경로 | 노출 순간 | 검토 문구 |
| --- | --- | --- | --- | --- |
| W01 · 확정 | `hand.json` | `home.paperTag` | 아침 소식·기사 띠 | 단신 |
| W02 · 확정 | `hand.json` | `home.gut.fair` | 업무 성공 전망 · 괜찮을 때 | 이 정도면 해볼 만해. |
| W03 · 확정 | `hand.json` | `home.gut.shaky` | 업무 성공 전망 · 불안할 때 | 될지 좀 불안한데. |
| W04 · 반려 | `raising.json` | `familiarHead.text` | 성장 둔화 점 표시 · 읽어주기 | 성장 둔화 |
| W05 · 반려 | `raising.json` | `familiar.1.text` | 성장 둔화 · 첫 단계 | 같은 업무를 반복해 실력이 평소보다 조금 덜 늘어요. |
| W06 · 반려 | `raising.json` | `familiar.2.text` | 성장 둔화 · 중간 단계 | 같은 업무를 반복해 실력이 더디게 늘어요. |
| W07 · 반려 | `raising.json` | `familiar.3.text` | 성장 둔화 · 마지막 단계 | 같은 업무를 반복해 실력이 아주 조금만 늘어요. |
| W08 · 확정 | `raising.json` | `combo.practice_rest.text` | 연습 뒤 휴식 | 쉬고 나니 다리가 한결 풀렸다. |
| W09 · 반려 | `raising.json` | `combo.variety_fan.text` | 예능 연습·촬영 뒤 팬 소통 | ‘오늘 첫인사 할 때 카메라를 잘못 봤어요.’ |
| W10 · 반려 | `raising.json` | `combo.talk_practice.text` | 대화·식사 뒤 연습 | ‘오늘 연습 찍어 주세요. 숙소 가서 보게요.’ |
| W11 · 확정 | `raising.json` | `combo.report_meeting.text` | 보고 뒤 미팅·조건 협상 | 오전에 받은 질문이 또 나왔다. 이번엔 바로 답했다. |
| W12 · 반려 | `raising.json` | `ui.comboLink.text` | 오전·오후 카드 사이 연결선 | 이어서 하면 좋은 일정 |
| W13 · 반려 | `raising.json` | `ui.askPin.text` | 주간 요청에 해당하는 카드 핀 | 이번 주 요청에 해당하는 카드 |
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
| W33 · 반려 | `asks.json` | `outcome.miss.ceo.text` | 대표 요청 미달성 | 대표가 주간표를 다시 봤다. ‘이거 내가 부탁했었지?’ |
| W34 · 반려 | `asks.json` | `outcome.miss.member.text` | 멤버 요청 미달성 | ‘저 그거 기다렸어요.’ `{이름}` 쪽에서 먼저 얘기했다. |

## 화면에서 확인할 부분

- 매니저의 감은 ‘이건 되겠는데.’ → W02 → W03 → ‘이건 좀 어렵겠는데.’ 순이다. 카드 실행을 막는 뜻은 담지 않았다.
- 같은 멤버에게 같은 업무를 반복 배치할수록 다음에 얻는 실력 성장량이 줄어든다. W04는 성장 둔화 표시의 읽어주기 이름이다. 카드 보드에는 2단계부터 단계 문구가 보인다.
- 조합은 오후가 성공 이상일 때 붙는다. 현재 카드 판에서는 조합 표시가 공통 배지로 보인다. 승인된 2C와 이번 조합 문구가 결과에 나오는 연결은 적용 전 확인한다. `vocal_stage`의 오후 조건은 카메라 연습이다.
- W11은 오전에 받은 질문에 답을 준비한 효과가 외부 미팅·조건 협상에서 드러나는 기록이다.
- 준익 원고 S12의 연습 중 피드백, S14의 차분한 대사와 속뜻, S19의 짧은 팬 소통 문장을 참고했다.
- W12·W13은 연결선과 요청 핀을 설명하는 읽어주기 문구다. W18의 `{n}`은 이미 현재/전체 형태로 들어온다. 주간 요청은 승인된 보컬 문구와 같은 멤버 말투를 사용하며 이름과 횟수 변수는 그대로 둔다.

## 반려 10칸 재시안

W04–07은 A 또는 B를 한 세트로 검토한다. 카드 보드에서 처음 보이는 단계 문구는 W06이다. W09는 공개 소통에서 쓸 수 있는 말로, W10은 팀 안에서 오가는 말로 썼다. W33–34는 요청 종류와 달성 횟수에 관계없이 쓰는 결과 문구다.

| 번호 | 노출 순간 | A | B |
| --- | --- | --- | --- |
| W04 | 반복 표시 이름 | 반복 페널티 | 반복 배치 불이익 |
| W05 | 반복 1단계 | 반복 배치 · 성장량 소폭 감소 | 같은 일이 이어져서 평소보다 조금 덜 늘어요. |
| W06 | 반복 2단계 | 반복 배치 · 성장량 감소 | 같은 일이 쌓여서 평소만큼 늘기 어려워요. |
| W07 | 반복 3단계 | 반복 배치 · 성장량 크게 감소 | 같은 일만 이어져서 이번엔 느는 폭이 작아요. |
| W09 | 예능 연습·촬영 뒤 팬 소통 | ‘아까 인사 연습했거든요. 지금 한번 해볼게요.’ | ‘오전엔 렌즈만 보고 연습했어요. 지금은 좀 덜 어색하네요.’ |
| W10 | 대화·식사 뒤 연습 | ‘아까 말씀드린 데부터 해봐도 돼요?’ 멤버가 먼저 자기 파트를 꺼냈다. | ‘아까 그 얘기요. 말로 하니까 설명이 안 됐는데, 여기 한번 봐주세요.’ |
| W12 | 오전·오후 카드 연결선 읽어주기 | 오전·오후 일정 조합 | 조합 보너스가 있는 일정 연결 |
| W13 | 주간 요청 핀 읽어주기 | 주간 요청에 맞는 일정 | 주간 요청 진행에 필요한 일정 |
| W33 | 대표 요청 미달성 | 대표가 횟수를 한 번 더 셌다. ‘여기까지 한 거야?’ | ‘알았어. 이번 주는 한 데까지만 적어 둬.’ |
| W34 | 멤버 요청 미달성 | `{이름}`이 다들 나간 뒤에 물었다. ‘매니저님, 다음 주에 또 부탁드려도 돼요?’ | `{이름}`이 일정표를 한 번 더 봤다. ‘아, 이번 주는 여기까지구나.’ |
