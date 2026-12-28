# RES-070 독립 유료 웹게임 사업 사례 — 탐색 초안

[관측표](data/res-070-paid-webgame-cases.csv) · [RES-070 전체 관측 24행 · 연결 페이지 발췌 18행](../02-reference/observation-audit.csv)

2026-12-11 탐색 기록 · 원문 대조 전
> **결론: [res-070-paid-webgame-cases.md](res-070-paid-webgame-cases.md)** · [원문 대조](res-070-verification.md) — 이 노트의 §6 초안은 결론 문서가 대체한다.

## 1. 핵심 질문과 가설
- 질문: 앱스토어·Steam 밖, 브라우저에서 직접 결제받는 게임·인터랙티브 픽션이 얼마나 팔렸고, 왜 성공·실패했나.
- 가설(검증 전): 브라우저에서 직접 파는 순수 유료 게임은 공개 매출 자료가 거의 없다. 공개된 성공은 대부분 "무료 웹 + 부분 유료(구독·앱)" 형태다.
- 연동: RES-045(웹 결제), RES-054, RES-019(포니: 한국 웹 직접 결제 사례, 이미 DB에 있음).

## 2. 레퍼런스 비교표
| 사례 | 웹 결제 방식 | 공개된 값 | 등급 | CSV |
|---|---|---|---|---|
| Fallen London | 무료 웹 + 월 구독(Exceptional Friends) | 구독자 수천 명, 지출자 약 6%, 운영비 전부는 못 댐 | B(회사주장) | R070-001~003 |
| A Dark Room | 웹 무료, iOS 유료 | iOS 2년 총매출 697,270달러, 순이익 191,810달러 | B(자기공개) | R070-006~008 |
| Wordle | 무료 웹, NYT 인수 | low seven figures(정확액 비공개) | B(보도) | R070-010 |
| Universal Paperclips | 무료 웹 | 매출 공개 못 찾음 | D | R070-012 |
| Choice of Games | 앱·Steam·웹 병행 | 작가 포럼: 앱 비중 큼, 웹은 미미(비공식) | D | R070-014 |
| 모바일 웹샵 일반 | 웹샵 링크 | 10달러 결제 시 순수입 iOS 약 9.5, Google Play 약 7.0 | C | R070-016 |

## 3. 관측과 출처
- [수집 기록] Failbetter는 "Fallen London만으로 운영비를 다 못 댄다"고 씀. 구독자는 "수천 명", 지출 플레이어는 마지막 확인 시 약 6%. 출처: https://www.failbettergames.com/news/state-of-the-studio-2024 (B, 회사주장)
- [수집 기록] A Dark Room 개발자 회고: iOS 2년 총매출 697,270달러, 순이익 191,810달러. 출처: https://gamedeveloper.com/business/a-two-year-look-at-the-sales-of-chart-topping-ios-title-i-a-dark-room-i- (B). 같은 글에서 유료 다운로드 수가 기간별로 엇갈려 보여 원문 대조 필요.
- [수집 기록] Wordle은 2022-01 NYT가 low seven figures에 인수, 계속 무료. 출처: https://techcrunch.com/2022/01/31/popular-puzzle-game-wordle-is-being-purchased-by-the-new-york-times (B)
- [수집 기록] Unity 블로그: 10달러 웹샵 결제의 개발자 순수입은 iOS 링크형 약 9.5~9.6, Google Play 약 7.0~7.1, 직접 유입 10달러. 모바일 기준. (C)
- [모름] Fallen London의 웹 직접 결제 vs 앱·스토어 매출 비율, Kingdom of Loathing·Universal Paperclips 매출, 한국 웹게임 매출.
- 등급이 D인 줄은 검색 스니펫만 본 것이라 단독 근거로 쓰지 않음. 전체 목록은 CSV 참고.

## 4. 성공 사례 · 실패 사례 · 반례
- 성공(조건부): A Dark Room — 웹 무료로 퍼뜨리고 앱에서 판매. 순수 웹 결제 성공이 아님 [사실+해석].
- 성공(조건부): Fallen London — 오래 유지되는 웹 구독. 그래도 운영비 전부는 못 댐 [사실].
- 출구형: Wordle — 결제 없이 인수 [사실].
- 실패·중단: Glitch(브라우저 MMO, 이용자 부족으로 종료, D). Arkheron(Steam이라 웹 아님, 비교용, D). 둘 다 스니펫만 확인, 웹 직접 결제 실패의 직접 사례는 아님.
- 반례/한계: 순수하게 "자체 웹에서 1회 결제로 판매"하는 게임의 공개 매출 사례는 이번에 못 찾음. itch.io 유료 게임 다수가 월 50달러 미만이라는 가이드 서술(D, 검증 안 됨).
- 웹 직접 결제의 이점·한계: 이점은 수수료 차이(Unity 수치, C). 한계는 유입·인지도를 스스로 만들어야 하고, Fallen London은 유료 지출자 비율이 약 6%에 그침 [사실+해석].

## 5. 막힌 곳 · 모름
- 직접 열어 본 원문은 Failbetter 글과 A Dark Room 글(요약 도구 경유) 2건뿐. 나머지는 검색 스니펫(D).
- Kingdom of Loathing, 김준익 웹게임, 프론티아 등 웹 스토리 플랫폼 매출은 검색 1회로 못 찾음(시간 부족).
- 2라운드(원문 확인 2026-12-11): A Dark Room 유료 다운로드는 첫 12개월 773,933건, 2014.11~2015.10 202,440건으로 서로 다른 기간이라 모순 아님. Glitch 종료는 2012-11 회사 공지(이용자 부족)로 B. Choice of Games 포럼은 모바일 스토어 약 70~75%, Steam 18~30%, 자체 웹 2~5%(작가 자기보고, C). 앞서 '80%' 스니펫은 원문에 없어 폐기. itch.io 기본 수수료 10%(공식, A) 추가.

## 6. 초안(메인 검수 전)
- [제안 초안] DEBUT 적용 가능성: 웹 직접 결제는 수수료 면에서 유리하나, 공개 성공 사례는 "무료 진입 + 일부 유료" 구조가 많음.
- [제안 초안] 어려운 이유·리스크: 유입 채널을 직접 만들어야 하고, 지출자 비율이 낮을 수 있음(Fallen London 약 6%).
- [제안 초안] 기존 기획에서 바꿀 만한 것: 본편 일부 무료 공개 + 결제 지점을 두는 구조를 검토.
- [제안 초안] 프로토타입에서 검증할 실험: 무료 구간 도달자 중 결제 전환율 측정.
- [제안 초안] 권장안과 신뢰도: 무료 진입 + 부분 결제 병행 검증. 신뢰도 하(원문 대조 부족).
- 3라운드(원문 확인 2026-12-11): Kingdom of Loathing(후원·굿즈, 계정 30만)·Universal Paperclips(웹 무료, 모바일 유료판)는 위키로 B. Stripe 미국 기본 요율 2.9%+0.30달러(공식, A). 자체 사이트 1회 결제 스토리 게임의 판매 수치 사례는 못 찾음.
