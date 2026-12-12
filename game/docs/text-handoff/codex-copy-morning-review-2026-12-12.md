# DEBUT 아침 보고·평가·보충 연습 문구 검토안

핸드오프의 3번 분야 24칸 중 승인된 4칸을 뺀 20칸의 초안이다. 승인 문구 3A–3D는 기존 검토 문서에 있다. 게임 데이터 적용은 Claude 검토 뒤에 진행한다.

[Claude 핸드오프](./codex-placeholders-2026-12-12.md) · [확정 문구](./codex-copy-pilot-review-2026-12-12.md) · [준익 DB S12](https://github.com/360-degree-parallax/junik-ref/blob/main/source/text-junik.md#L489-L498) · [준익 DB S31](https://github.com/360-degree-parallax/junik-ref/blob/main/source/text-junik.md#L1239-L1251)

## 검토 문구 20칸

아래 20칸은 사용자 확정 문구다.

| 번호 | `game/data/` 파일 | JSON 경로 | 노출 순간 | 검토 문구 |
| --- | --- | --- | --- | --- |
| M01 · 확정 | `morning.json` | `rows.evaluation` | 아침 목록 · 평가 | 평가 결과 |
| M02 · 확정 | `morning.json` | `rows.ledger` | 아침 목록 · 월말 자료 | 월말 노트북 |
| M03 · 확정 | `morning.json` | `rows.offer` | 아침 목록 · 회사에서 온 제안 | 회사 제안 |
| M04 · 확정 | `morning.json` | `rows.meeting` | 아침 목록 · 바로 열 수 있는 회의 | 회의 안건 |
| M05 · 확정 | `morning.json` | `eval.target` | 평가 카드 · 통과선 | 통과 기준 |
| M06 · 확정 | `morning.json` | `eval.avg` | 평가 카드 · 현재 팀 평균 | 팀 본업 평균 |
| M07 · 확정 | `morning.json` | `eval.extendHead` | 데뷔 평가 미달 · 안내 제목 | 데뷔 평가 연장 |
| M08 · 확정 | `morning.json` | `eval.extendDays` | 데뷔 평가 미달 · 재평가까지 남은 기간 | `{n}일 뒤 다시 평가` |
| M09 · 확정 | `morning.json` | `eval.drillHead` | 월말 평가 미달 · 안내 제목 | 보충 연습 주간 |
| M10 · 확정 | `morning.json` | `eval.drillDays` | 월말 평가 미달 · 보충 연습 기간 | `오늘부터 {n}일간 오전은 보충 연습.` |
| M11 · 확정 | `morning.json` | `eval.ceo.pass` | 기준을 여유 있게 넘겼을 때 · 대표 | 좋네. 자, 다음 일정 가져와 봐. |
| M12 · 확정 | `morning.json` | `eval.ceo.fail` | 기준을 크게 못 넘겼을 때 · 대표 | 뭐가 제일 안 됐어? 그것부터 보자. |
| M13 · 확정 | `morning.json` | `drill.label` | 아침에 고정된 연습 카드 이름 | 보충 연습 |
| M14 · 확정 | `morning.json` | `drill.lock` | 오전 칸을 바꿀 수 없는 이유 | 평가 뒤 잡힌 고정 일정이에요. |
| M15 · 확정 | `tasks.json` | `tasks[7].text.success` | 보충 연습 성공 · 저녁 기록 | ‘후렴 됐죠? 그다음부터 볼게요.’ |
| M16 · 확정 | `tasks.json` | `tasks[7].text.great` | 보충 연습 대성공 · 저녁 기록 | 끝까지 맞자 ‘방금 거 찍었어요?’ 했다. |
| M17 · 확정 | `tasks.json` | `tasks[7].text.botch` | 보충 연습 크게 실패 · 저녁 기록 | ‘잠깐요. 다 다른 데서 들어갔어요.’ |
| M18 · 확정 | `today.json` | `appr.train_team4.order` | 첫 이틀 합동 연습 · 트레이너가 순서를 잡을 때 | 카운트 세 주면 처음엔 덜 엇갈리겠지. |
| M19 · 확정 | `today.json` | `appr.train_drill.order` | 보충 연습 · 트레이너가 순서를 잡을 때 | 틀린 데는 잡겠다. 질문은 좀 줄겠네. |
| M20 · 확정 | `today.json` | `appr.train_drill.free` | 보충 연습 · 멤버끼리 먼저 맞출 때 | 어디서 틀렸는지 서로 얘기해 보겠지. |

## M12·M18·M19 검토 기록

| 번호 | A | B | C |
| --- | --- | --- | --- |
| M12 | 자, 한 번 더 보자. 뭐부터 손볼래? | 일단 앉아. 네가 본 얘기부터 해 봐. | 뭐가 제일 안 됐어? 그것부터 보자. |
| M18 | 첫 박은 맞겠네. 다들 선생님 눈 좀 보겠다. | 카운트 세 주면 처음엔 덜 엇갈리겠지. | 넷 다 선생님 보고 들어가면 첫 동작은 맞겠지. |
| M19 | 틀린 데는 잡겠다. 질문은 좀 줄겠네. | 다시 돌릴 때마다 어디서 틀렸는지 짚어주겠지. | 한 번 멈추고 보면 아까 놓친 데가 보이겠지. |

사용자 선택: M12 C · M18 B · M19 A.

## 화면에서 확인할 부분

- 데뷔 평가 미달은 재평가 일정으로 이어진다. 월말 평가 미달에는 오전 보충 연습 안내가 따로 붙는다. 근소한 통과·미달에는 승인한 3B를 공통으로 쓴다.
- M15는 한 구간에서 다음으로 넘어가는 장면, M16은 끝까지 맞춘 장면, M17은 들어가는 지점부터 엇갈려 멈춘 장면이다. 보충 연습의 일반 실패에는 승인한 3C가 나온다. 영상 촬영 여부를 확정하는 대사는 넣지 않았다.
- `today.json`의 `appr` 안에서 `train_team4.order`, `train_drill.order`, `train_drill.free`는 각각 점이 포함된 문자열 키다.
- DEC-122 지난주 요청 요약 `askLine*` 3칸은 현재 데이터에 자리글로 존재한다. 원 인계표 99칸 밖의 항목이라 이번 20칸과 별도로 검토한다.
