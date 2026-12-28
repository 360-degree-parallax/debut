# RES-069 원문 대조 결과

[RES-069 관측 18행 중 재열람 텍스트가 있는 행 14개](../02-reference/observation-audit.csv)

당시 대조 결과: 확인 6 / 수정 3 / 강등 1 / 미확인 8 (대상 18)

- 대상 문서: [res-069-multi-ending-fandom-notes.md](res-069-multi-ending-fandom-notes.md), [data/res-069-multi-ending-fandom.csv](data/res-069-multi-ending-fandom.csv)
- 대조일: 2026-12-11 · 별도 세션 검토
- 방법: 줄마다 source_url을 curl로 하나씩 열음(약 2초 간격, 기본 설정 그대로). 로그인·가입 없음. 포럼은 집계만 보고 이름은 모으지 않음. 위키 글은 본문 전체에서 찾음.
- 막힌 곳 8곳(우회 안 함, limitations에 미확인으로 적음):
  - R069-001 AO3: secure.ao3.org는 홈으로 보내고 작품 건수가 없음. archiveofourown.org는 연결 실패. 직접 확인: archiveofourown.org/tags/(태그)/works 상단 건수
  - R069-002 · 010 · 012 Fanlore 403. 직접 확인: fanlore.org/wiki/Undertale · Slay_the_Princess · Princess_Maker
  - R069-003 cyberpost.co 403 / R069-009 twinfinite.net 403 / R069-011 medium.com 403 / R069-014 axios.com 403. 직접 확인: 각 주소

## 대조표

| record_id | 주장(짧게) | 판정 | 원문 근거 | 고친 내용 |
|---|---|---|---|---|
| R069-001 | Undertale 하위 태그 1,486건 | 미확인 | 홈 화면만 열림(전체 19,060,000건 같은 사이트 전체 값만 있음) | limitations만 |
| R069-002 | Fanlore: 독자 투입·AU 많음 | 미확인 | 403 | limitations만 |
| R069-003 | 학살 루트 정사 발언 못 찾음 | 미확인 | 403 | limitations만 |
| R069-004 | Kotaku: Fox가 학살 루트 낙인이 아쉽다고 함 | 수정 | 원 주소 404. 같은 매체 2017-08-21 글에서 낙인이 아쉽다고 한 사람은 팬(Discord 인용). Fox 발언 아님 | 주소·날짜·값 고침, D→B |
| R069-005 | 한 사이트가 707 루트를 1위로 꼽음 | 수정 | 원문에서 707이 1위 맞음. 의견 글 | D→C |
| R069-006 | 세 루트를 같은 연속선으로 봄 | 수정 | 포럼: 순서 의견은 갈림. 한 답글은 "각자 세계에서 정사", 다른 답글은 "루트는 속편이 아님". 같은 연속선이라는 말은 없음 | 값 고침, D→C |
| R069-007 | DDLC 모드·Salvato 호의·Just Monika | 확인 | 위키: Monika After Story 등 모드, Salvato가 모딩 접근성을 반김, "Just Monika" 밈 | 없음 |
| R069-008 | Detroit 엔딩 45 안팎(85) | 강등 | Push Square는 총 수를 세지 않겠다고 함. 45는 없음. 85 근거 글은 403 | 값 NA, U |
| R069-009 | Cage: 완주율 75% 이상 | 미확인 | 403 | limitations만 |
| R069-010 | Slay the Princess 팬 창작 | 미확인 | 403 | limitations만 |
| R069-011 | Princess Maker 2 엔딩 74개 | 미확인 | 403 | limitations만 |
| R069-012 | Princess Maker 한국 인기·정사 이름 | 미확인 | 403 | limitations만 |
| R069-013 | ME3: 4/5 확장 발표, 6/26 Extended Cut, 3월 Retake | 확인 | 위키: 4/5 무료 DLC 발표, 6/26 출시, 3/21 Muzyka 공개서한, 3월 중순 Retake 캠페인. 확장판은 엔딩을 크게 안 바꾸고 설정 구멍을 메움. 정사 지정 서술은 없음 | 없음 |
| R069-014 | Axios: 청원·괴롭힘·개발자 의견 갈림 | 미확인 | 403 | limitations만 |
| R069-015 | F/sn 루트 3개, 한 루트 끝내면 다음 열림, 호감도로 True Ending | 확인 | 위키 Gameplay 문장과 같음 | 없음 |
| R069-016 | Clair Obscur: 정답·정사·공식 엔딩 없음 | 확인 | Kotaku 2025-10-08: 작가가 세 가지 모두 없다고 말함 | 없음 |
| R069-017 | Detroit 흐름도 있고 타인 비교 통계 서술은 못 찾음 | 확인 | 위키: 챕터 중·직후 흐름도 보기, 되감기. 비교 통계 서술 없음 | 없음 |
| R069-018 | MM 루트 7개, 707·Jumin 인기투표 상위, 2017-07 커버, Jaehee는 연애 아님 | 확인 | 위키: 7개 중 선택, 2017-07 첫 돌 인기투표 상위 707·Jumin 커버 출시, Jaehee 루트만 명시적 연애 아님 | 없음 |

## notes 1~5절 중 CSV와 다른 주장 (notes는 고치지 않음)

| 위치 | notes 서술 | 원문 대조 결과 |
|---|---|---|
| 2절 표, 3절 | Detroit 엔딩 "40여 개 이상"·"45 안팎 또는 85" | 인용한 Push Square 글은 총 수를 세지 않음. 근거 없음 |
| 2절 표 | Mystic Messenger 캐릭터별 루트(6명) | 위키는 선택 가능한 루트 7개(CSV R069-018이 맞음) |
| 3절 | Kotaku: 낙인이 아쉽다는 취지(Fox 발언으로 보도) | 팬 발언. Fox 발언 아님 |
| 3절 | F/sn: 한 팬 블로그는 모두 정사 주장, MAL은 의견 갈림 | MAL 글은 갈림이 맞으나 "같은 연속선"이라는 말은 없음 |
| 2절 표 | ME3: 제작사가 원본 엔딩을 정사로 둠 | 위키에 정사 지정 서술 없음(notes 3절이 이미 확인 못 함이라 적음) |
| 3절 | DDLC 팬 선택 쌍이 Fanlore에 기록 | CSV는 이미 뺌. 이번엔 Fanlore가 403이라 확인 못 함 |
