# RES-036 원문 대조 결과

원문 대조 결과: 확인 14 / 수정 5 / 삭제 0 / 미확인 6 (대상 25)

- 대상 문서: [res-036-ip-lifecycle.md](res-036-ip-lifecycle.md) · [data/res-036-ip-lifecycle.csv](data/res-036-ip-lifecycle.csv) · [data/res-036-channel-snapshots.csv](data/res-036-channel-snapshots.csv)
- 대조일: 2026-12-10 · 대조자: Claude
- 방법: ① MD의 모든 집계 숫자를 CSV에서 다시 계산함(`python3 -I`, 날짜 정렬 뒤 이웃 간격의 중앙·최대, 조회수 합·상위 2편 비중·중앙값·나머지 평균). ② CLIFF 채널 목록과 작품 4개를 curl · Playwright로 열어 봄. ③ CSV 177행에서 무작위 25행(seed 36: Dantemaro 9 · PALtae 8 · Michi 6 · Minh Ai Core 2)을 원문과 맞추려 했음.
- 원문 접근: **Patreon 사이트맵 4개 모두 Cloudflare 봇 확인 화면(403)**, **Urlebird도 403**. 우회하지 않음. 그래서 25행 원문 대조는 모두 미확인. 사람이 브라우저로 확인할 곳: https://www.patreon.com/cw/Michiaiart/sitemap?l=ko-KR · https://www.patreon.com/cw/paltae/sitemap · https://www.patreon.com/cw/dantemaro/sitemap · https://www.patreon.com/AshgladesStudio/sitemap · https://urlebird.com/user/minh.ai.core/
- 25행 표본 record_id: 036-1 · 6 · 15 · 20 · 21 · 46 · 63 · 64 · 69 · 73 · 85 · 89 · 94 · 100 · 101 · 102 · 105 · 111 · 126 · 129 · 139 · 144 · 148 · 161 · 167
- 접속: 클라우드 접속 지역, CLIFF 영문판.

## 대조표

| 주장(짧게) | 위치 | 판정 | 원문 근거 | 고칠 내용 |
|---|---|---|---|---|
| 게시물 177개 = 50+50+50+9+18 | MD 방법·표본 | 확인 | CSV 177행, record_id 177개 모두 다름, 중복 키(계정+사이트맵 줄) 중복 0 | 없음 |
| Michi 50, 9/15~12/4, 중앙/최대 2/3일 | MD 관측 표 | 확인 | CSV 재계산 같음 | 원문은 403(아래) |
| PALtae 50, 9/18~12/8, 2/5일 | MD 관측 표 | 확인 | CSV 재계산 같음 | 없음 |
| Dantemaro 50, 11/19~12/9, 0/1일 | MD 관측 표 | 확인 | CSV 재계산 같음 | 없음 |
| Ashglade 9, 12/4~12/8, 0/3일 | MD 관측 표 | 확인 | CSV 재계산 같음(중앙 0.0) | 없음 |
| Michi 시리즈 라벨 12, unclear 33 | MD 관측 1 | 확인 | CSV: series 12 · unclear 33 · extra 3 · music 1 · teaser 1 | 없음 |
| PALtae 13/10/14/1/1/1/10 | MD 관측 2 | 확인 | CSV: series 13 · teaser 10 · extra 14 · visual 1 · music 1 · 공지 1 · unclear 10 | 없음 |
| Dantemaro 시리즈 12, 티저 8 | MD 관측 3 | 확인 | CSV: series 12 · teaser 8 · unclear 24 · visual 2 · written 2 · 공지 1 · music 1 | 없음 |
| Dantemaro 11/18 글: 4분+ 편집 9시간+(자기보고) | MD 관측 3 | 미확인 | Patreon 403. 또 11/18은 CSV 범위(11/19~) 밖이라 CSV로도 못 따라감 | 원문 확인 전까지 '미확인 자기보고'. CSV에 그 줄 추가 |
| 밍아이코어 18편 합 3,071,300, 상위 2편 2,342,310 = 76.26%, 중앙 23,970, 나머지 평균 약 45,562 | MD TL;DR · 관측 5 | 확인 | CSV 재계산 모두 같음(76.26%, 45,561.9) | 없음. 단 상위 2편은 '3개월 · 2개월 전' 영상(도구 홍보) |
| 밍아이코어 TikTok 전체 41개 | MD 관측 5 | 미확인 | Urlebird 403 | 원문 확인 전까지 분모 41은 미확인 |
| 무작위 25행 원문 대조 | CSV | 미확인 | Patreon(23행) · Urlebird(2행) 모두 403 | 사람이 위 링크로 확인 |
| 계정 14개, 30~50편 목표 3개만 충족 | MD 방법·표본 | 확인 | 4 Patreon + 1 TikTok + CLIFF 10 − 밍아이코어 중복 1 = 14. 50편 계정 3개 | 없음 |
| 10개 채널 모두 후속 스냅샷이 더 큼 | MD CLIFF 관측, 채널 CSV | 확인 | CSV 10쌍 모두 new > old. 대조 시점 공개 값도 10개 모두 CSV 'new'보다 큼(예 RIMO 58,504) | 없음 |
| RIMO 55,704 · Black Latte 14,162 · 밍 4,343 · Naduk 2,691 등 정확값 | 채널 CSV | 미확인 | 숫자가 실시간으로 바뀜. 대조 시점 값: RIMO 58,504 · Black Latte 15,743 · 밍 4,455 · 나덕 2,800. 옛 주소(`?view=channels`)는 목록을 그리지 않음 | 정확값 대조 불가 |
| 두 스냅샷 모두 observed_at 2026-12-10 | 채널 CSV · 작품 관측 | 수정 | 같은 날 대조 값과 차이가 큼(RIMO +2,800). 작품도 갱신일보다 옛 값(아래 3건). 'new'도 12-10 관측이 아닐 가능성 | observed_at을 'NA(크롤 시점 모름)'로. 날짜를 아는 값만 12-10 |
| 각 채널 시리즈 수 | 채널 CSV series_count | 확인 | 10개 채널 시리즈 수가 지금 목록과 같음(RIMO 3, CLIFF STUDIO 4 …) | 없음 |
| Naduk 불규칙 연재를 자기소개에 명시 | MD CLIFF 관측 | 확인 | 채널 소개 "Currently publishing irregularly." | 없음 |
| 플랫폼 전체 채널 79→81 | MD CLIFF 관측 | 미확인 | 지금 "Showing 20 of 83 channels". 옛 값은 확인 못 함 | 대조 시점 83 같이 적기 |
| 10개 채널 고른 기준 | MD 방법 | 수정 | 지금 팔로워 순 상위 20에 NUOYE-ii(7,096) · WENSI(6,137) · wuc-dc(5,035) · XXDD(4,824) 등이 있는데 목록에 없음 | '팔로워 상위 10'이 아니면 고른 기준을 적기 |
| RIMO Erosion 시즌2 1~3회차 | MD CLIFF 관측 | 수정 | work-5guuvs(Erosion 2): 4화. EP3 11/29, EP4 12/7 공개 | 12/10 기준이면 4화. 스냅샷 시각 적기 |
| PATCH Lacrimosa 금요일 정기 연재 | MD CLIFF 관측 | 확인 | 채널 소개 "serialized every Friday at 9:00" | 없음 |
| Lacrimosa 7본편/5특전/티저 | MD CLIFF 관측 | 미확인 | 지금 "9 episodes"(본편 6 공개 + 공개 예정), 보너스 2 · 스페셜 3 · 스핀오프 5 · 티저. 세는 법이 달라 맞춰 볼 수 없음 | 세는 기준 적기 |
| BELLSCENE MY SEAT 9회차/7특전 | MD CLIFF 관측 | 수정 | my-seat: 회차 13 · 특전 10, 갱신 12/3 | 12/10 값이 아님. 스냅샷 시각 적기 |
| 뭇웃 FUSE 4회차/트레일러 | MD CLIFF 관측 | 수정 | fuse: 6 episodes, 갱신 11/22(EP5 22:06 · EP6 27:02) + 특전 1(20코인) | 11/22 이전 값임. 시각 적기 |

## CSV 형식 점검
- 등급: Urlebird는 TikTok을 긁어 보여 주는 제3자 미러임. AppMagic 같은 집계·추정 회사가 아님. CSV의 B는 높음 → 기준 §2로 C(공개 수치 사본), 원문 확인 전까지는 D로 읽기 권고.
- Patreon 사이트맵 A: 게시 날짜·제목은 A(공식 페이지)가 맞음. 단 `content_type`은 조사자가 제목으로 붙인 코딩이라 A가 아님. 코딩북·자기 검수 기록이 없음.
- 칸: 기준 §6의 `market` · `value_type` · `observation_type` 없음(옛 지시서 필드 `region`). 없는 값을 `N/A`로 씀(기준은 `NA`).
- MD ↔ CSV: 숫자는 모두 맞음. 다른 점은 Dantemaro 11/18 글(MD에만 있음)과 밍아이코어 분모 41(CSV에 근거 없음).

## 해석 점검
- [사실] 집계 계산은 깨끗함. 177행 모두 재현됨.
- [사실] 원문은 하나도 다시 열지 못함(Patreon · Urlebird 모두 봇 차단). 그래서 '게시 간격 2일'은 'CSV 안에서는 맞음, 원문은 미확인'.
- [해석] '중앙 게시 간격 2일 / 0일'은 게시글 간격임. MD도 '영상 편수 아님'이라고 바르게 적었음. 과잉 해석 없음.
- [해석] 밍아이코어 76% 쏠림의 상위 2편은 가장 오래된 영상(2~3개월). 오래 쌓인 것과 고정 노출이 섞임. MD가 이를 적었음. 맞는 처리.
- [한계] CLIFF 작품·채널 값이 기준일 표기(12-10)보다 옛 값인 것이 3건 이상. '같은 날 두 스냅샷'이 아님. MD도 '크롤 시차'라고 적었으나 CSV `observed_at`은 12-10으로 되어 있어 어긋남.
- [한계] 팔로워 증가는 '모두 늘었다'까지만 말할 수 있음. 경과 시간을 몰라 증가율·정체 판단은 불가. MD도 그렇게 적었음.

## 결정에 주는 영향
- 'MODIFY: 본편 원본 3편 + 파생 12개' 제안은 '여러 창작자가 한 사건을 본편·티저·외전·스틸로 나눠 올린다'는 관측에 기댐. 이 관측은 CSV 안에서는 맞으나 원문 미확인. 근거 강도는 '약'으로 둠.
- 사람이 Patreon 사이트맵 4개를 브라우저로 열어 25행만 맞춰 보면 '원문 대조 완료'로 올릴 수 있음. 그 전까지 상태는 '부분 완료'.
