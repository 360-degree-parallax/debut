# DEBUT 오리지널 배경음

2026-12-13 · 전곡 신규 작곡 · 44.1 kHz 스테레오 MP3 · 전체 구간 반복

| # | 파일 | 곡명 | BPM | 초 |
|---|---|---|---:|---:|
| 01 | title.mp3 | 아직 이름이 없던 날 | 82 | 93.66 |
| 02 | home.mp3 | 일신기획의 아침 | 103 | 111.84 |
| 03 | practice.mp3 | 다섯 여섯 일곱 여덟 | 124 | 92.90 |
| 04 | rest.mp3 | 아이스 네 잔 | 87 | 99.31 |
| 05 | field.mp3 | 창가 쪽 한 자리 | 113 | 101.95 |
| 06 | meeting.mp3 | 지금 손 든 사람 | 122 | 94.43 |
| 07 | report.mp3 | 영수증 뒷면 | 96 | 80.00 |
| 08 | night.mp3 | 막차가 끊긴 다음 | 66 | 87.27 |
| 09 | call.mp3 | 끊지 말고 잠깐만 | 74 | 103.78 |
| 10 | tense.mp3 | 삭제된 게시물 | 113 | 101.95 |
| 11 | evaluation.mp3 | 문 너머의 카운트 | 92 | 93.91 |
| 12 | stage.mp3 | 네 이름을 부르는 밤 | 132 | 87.27 |

피아노 음원은 Alexander Holm의 [Salamander Grand Piano](https://tonejs.github.io/audio/salamander/) 샘플을 리샘플링하고 믹싱했다. [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). 합주에는 Frank Wen과 기여자들의 FluidR3 GM을 사용했다.

타이틀 첫 네 마디의 선율은 리허설과 무대에서 같은 조성으로 다시 나온다. 전환은 700ms, 기본 음량은 25%다. 게임에는 레퍼런스 OST 녹음이 들어가지 않는다.

## ogg (2026-12-13 추가)
- 곡마다 `.ogg`(Opus 64 kbps 스테레오)를 mp3에서 만들어 둠. ogg를 재생할 수 있는 브라우저는 ogg를 먼저 받음(한 곡 약 0.9 MB, mp3의 약 절반) — 못 하면 mp3.
- 이음새 없는 반복 지점: `data/bgm.json` `loops`에 곡 길이(표본 수, 44.1 kHz)를 적어 둠. mp3를 디코드한 길이와 같음.
