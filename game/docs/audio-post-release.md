# DEBUT 사운드 라이선스와 출시 후 점검

제작 파일 수와 배포 권리 확인 건수를 구분한다. 저작자 표시가 필요한 음원은 [출처 기록](../public/audio/README.md)과 게임 내 표기를 함께 확인한다.

[제작 진행판 26③](../../PROJECT.md#work-5) · [음원 제작 기록](../public/audio/README.md) · [44개 파일 대조표](../../05-validation/production-1221/audio.csv)

**판정 보류 · 2026-12-21 · [기준 b3cab59e](https://github.com/360-degree-parallax/debut/commit/b3cab59ee195de5a35da7a633d5e792108e0c7c6)**

확인된 두 악기 라이선스는 상업적 이용을 허용한다. 실제 출시본의 고지와 모든 곡의 재료는 확인이 더 필요하다. 이 문서는 출시 후 버전별 재점검에 쓴다. 필수 고지는 최초 배포본부터 반영하고, 운영 중 누락을 발견하면 아래 수정 절차를 따른다.

> **2026-12-23 (DEC-245)** — 배경음을 모두 새로 만들어 16곡 · 징글 14개가 됨. 새 16곡의 악기 · 버전 · 권리는 곡별로 확정([음원 기록](../public/audio/README.md)). 아래 44개 대조와 비교표는 2026-12-21 기준이며 교체된 곡에는 적용하지 않는다. 징글 14개도 같은 날 새 악기로 바꿔 재료가 모두 확정됨. Salamander V2 · FluidR3를 쓰는 파일이 없어 게임 안 고지에서 뺌.

> **2026-12-24 (DEC-260)** — 배경음 · 징글 · 효과음을 모두 직접 합성한 FM 소리로 바꿈. 외부 녹음 악기를 쓰는 파일이 없어 Salamander V3 · FreePats · VSCO 2 고지를 게임에서 뺌. 남은 외부 재료는 관객 소리(Red Library, CC0)와 감정 보이스(Qwen3-TTS)다.

## 1. 무엇을 기재할까

| 사용한 재료 | 배포 시 적용 조건 | DEBUT에서 할 일 |
|---|---|---|
| Salamander Grand Piano · Alexander Holm | CC BY 3.0. 해당 녹음을 사용한 배포물에는 제공된 저작자·작품명·저작권 고지를 유지하고 라이선스 사본 또는 링크를 제공한다. 지정된 출처는 합리적으로 가능한 범위에서 연결하고 변형을 표시한다. | 아래 피아노 문구를 다른 음악 기여자와 동등하게 노출한다. 리샘플링과 믹싱을 명시한다. 저작자의 보증을 암시하지 않는다. |
| FluidR3 GM · Frank Wen과 기여자 | MIT. 사운드폰트의 복제물이나 상당 부분을 배포할 경우 저작권 고지와 허가문을 보존한다. | 현재 확인한 파일은 렌더링한 음원이다. 완성곡 재생만으로 원본 배포 조항이 반드시 적용된다고 단정하지 않는다. 출처 표기를 권장한다. SF2·샘플 묶음을 포함하면 사용한 배포본의 고지와 MIT 전문을 함께 넣는다. |
| 멤버 테마·징글 | 자체 작곡 기록만으로 악기와 샘플의 이용 조건을 확정할 수 없다. | 제작 세션이나 렌더링 기록에서 각 음원의 악기명·버전·출처를 확인한다. 직접 합성한 경우에도 그 근거를 남긴다. |
| [UI 효과음](../src/ui/sfx.ts) | 현행 구현은 Web Audio로 파형과 노이즈를 합성한다. | 파일형 징글과 분리해 관리한다. 외부 녹음을 도입하면 해당 출처를 추가한다. |

**원문** · [피아노 저작자·라이선스](https://github.com/Tonejs/audio/blob/efd8296360f9526e379bfbe5c1698ff54d6a1d34/salamander/README) · [CC BY 3.0 제3·4조](https://creativecommons.org/licenses/by/3.0/legalcode.en) · [FluidR3 배포 고지](https://metadata.ftp-master.debian.org/changelogs/main/f/fluid-soundfont/fluid-soundfont_3.1-5.3_copyright) · [MIT 본문](https://opensource.org/license/mit)

FluidR3의 Debian 배포 기록은 대조용이다. 프로젝트에서 사용한 정확한 패키지를 확인해 함께 온 저작권 고지를 우선한다. 별도 패키징에 붙은 조건을 완성곡에 일괄 적용하지 않는다. CC BY 표기는 해당 샘플에 한정한다.

## 2. 게임 고지 기준 문구

2026-12-21 · TEAM → 설정 → 음악 제작진과 라이선스에 요약 고지를 적용했다. [빌드 대조](../../05-validation/audio-release-1221.csv) 88개 일치. 아래는 상세 문구 초안이다.

제안 위치는 설정 → 제작진 → 음악 및 외부 리소스다. 아래 문구가 실제 게임에 적용됐는지는 출시본에서 확인한다.

> **Music & Sound**\
> DEBUT 오리지널 음악\
>
> **Salamander Grand Piano** — Alexander Holm\
> [샘플 배포본 설명](https://github.com/Tonejs/audio/blob/efd8296360f9526e379bfbe5c1698ff54d6a1d34/salamander/README) · [사용한 샘플 배포처](https://tonejs.github.io/audio/salamander/) · [CC BY 3.0 Unported](https://creativecommons.org/licenses/by/3.0/)\
> 피아노 샘플을 리샘플링하고 게임 음악에 믹싱했습니다.
>
> **FluidR3 GM** — Frank Wen and contributors\
> Copyright © 2000–2002, 2008 Frank Wen\
> [MIT License](https://opensource.org/license/mit)

원본이나 상당 부분을 동봉하는 경우에는 위 링크로 끝내지 말고 실제 배포본의 고지 전문을 앱 안에서도 읽을 수 있게 포함한다. 별도 OST, 트레일러, SNS 영상에 같은 음악을 쓰면 각 매체의 설명란이나 동봉 문서도 점검한다.

## 3. 현재 확인한 파일

저장소의 MP3 44개와 OGG 44개를 파일명으로 대조했다. ffprobe로 88개를 읽은 결과 MP3 44개, OGG 컨테이너의 Opus 44개였다. 태그에는 encoder, title, track, album만 있어 악기 출처를 복원할 수 없었다. 저장소에서 SF2·SFZ·MIDI 원본은 찾지 못했다. 이 확인 범위는 저장소이며 실제 마켓 설치본은 미검증이다. [BGM 설정](../data/bgm.json)에 30곡이 연결돼 있다. [징글 배정](../src/ui/jingle-map.ts)은 별도다. 아래 이름은 확장자를 생략했다.

### 기본 12개

Salamander와 FluidR3 사용을 묶음 단위로 확인했다. 곡별 악기 배정은 미확인이다.

`call` · `evaluation` · `field` · `home` · `meeting` · `night` · `practice` · `report` · `rest` · `stage` · `tense` · `title`

### 추가 14개

제작 기록과 [추가 커밋](https://github.com/360-degree-parallax/debut/commit/482ca9b9ea5881632c59901741a80487cf57ae9c)에 FluidR3가 명시돼 있다.

`bench-bossa` · `busking` · `cafe-jazz` · `deadline` · `empty-hall` · `encore` · `first-audition` · `late-message` · `morning-studio` · `rainy-dorm` · `rival-stage` · `rooftop-sunset` · `stair-comedy` · `strategy`

### 멤버 테마 4개

자체 작곡과 승인 기록이 있다. 네 곡 각각의 악기·샘플 기록이 필요하다.

`theme-doha` · `theme-junhee` · `theme-seungjae` · `theme-taegeon`

### 징글 14개

자체 작곡과 승인 기록이 있다. 14개 각각의 악기·샘플 기록이 필요하다.

`jingle/j-chapter` · `jingle/j-comeback` · `jingle/j-contract` · `jingle/j-day-end` · `jingle/j-day-start` · `jingle/j-debut-fanfare` · `jingle/j-eval-reveal` · `jingle/j-first-place` · `jingle/j-memory` · `jingle/j-news` · `jingle/j-small-win` · `jingle/j-soft-fail` · `jingle/j-suspense` · `jingle/j-week-start`

[삭제된 환경음 8종](https://github.com/360-degree-parallax/debut/commit/6022e8bb232660cb358a2fd5d26e2d076cf21f5c)은 현재 수량에서 제외했다. 이전 앱, CDN 또는 서비스 워커 캐시에서 계속 제공한다면 해당 버전은 별도로 검토한다.

### 추가 조사 · 기본 12곡과 테마·징글 18개

**판정** — 기본 12곡은 당시 OST 묶음의 저작자 고지와 현재 녹음의 대응을 확인했다. 테마와 징글은 제작 기록에 악기명이 없어 사용 재료 확정을 보류한다. 아래 음향 비교만으로 특정 샘플의 권리나 다른 소스의 부재를 단정하지 않는다.

- [기본곡 적용 PR #16](https://github.com/360-degree-parallax/debut/pull/16)과 제작 당시 DEBUT-OST.zip의 Credits.txt에 피아노는 Tone.js가 배포한 Alexander Holm의 Salamander, 합주는 Frank Wen과 기여자들의 FluidR3 GM으로 기록돼 있다. 이 고지는 앨범 단위다. 제목별 악기표는 없다.
- [Tone.js에 포함된 설명](https://github.com/Tonejs/audio/blob/efd8296360f9526e379bfbe5c1698ff54d6a1d34/salamander/README)은 V2라고 명시한다. 종전 초안의 V3 링크를 배포처 기록으로 교체했다. 실제 사용한 샘플의 개별 버전은 제작 세션이 확보될 때까지 크레딧에서 생략한다.
- [테마·징글 도입 당시 README](https://github.com/360-degree-parallax/debut/blob/489926fea6061678e927949a5e372b85fa5ca647/game/public/audio/README.md)에는 승인과 작곡 방식이 기록돼 있다. 당시부터 기준 커밋까지 테마·징글 36개 파일의 Git 객체는 그대로다. main 이력 2,180개 커밋에서 MIDI·SF2·SFZ·WAV·주요 작업 세션 확장자를 경로로 검색했으나 개별 배정 근거는 발견하지 못했다.

#### 파일별 비교 기록

OST 열은 보관본과 현재 MP3를 8kHz 모노로 디코딩한 뒤 구한 전체 파형의 정규화 상관 최댓값이다. 기본 12곡 모두 지연 0에서 0.9961 이상이었다. 바이트는 다르지만 같은 녹음의 재인코딩 기록과 부합한다.

나머지 두 점수는 **출처 추적용 후보**다. 8kHz 모노에서 단시간 스펙트럼을 평탄화한 뒤 정규화 상관의 최댓값을 구했다. Salamander는 배포처 MP3 30개를 원음과 ±1반음으로 바꿔 0.30초씩 곡 전체에서 탐색했다. FluidR3는 Debian 3.1-5.3의 악기·타악기 후보 1,735개를 0.20초씩 각 곡의 처음 10초 이내에서 탐색했다. 검색 수와 구간이 달라 두 열을 서로 비교하거나 확률로 해석하지 않는다. 일치하지 않아도 최고 후보가 하나씩 나온다. 마지막 열은 FluidR3의 샘플 이름, 반음 이동량과 곡 내 비교 위치다.

| 파일 | OST | Salamander | FluidR3 | 재확인 위치 |
|---|---:|---:|---:|---|
| call | 0.9996 | 0.677 | 0.651 | Rhodes G4(L):0 · 5.675초 |
| evaluation | 0.9982 | 0.534 | 0.363 | Rhodes E3(L):0 · 8.299초 |
| field | 0.9968 | 0.272 | 0.446 | Finger Bass D3:1 · 7.461초 |
| home | 0.9981 | 0.327 | 0.736 | Acoustic Bass C3:-1 · 0.007초 |
| j-chapter | — | 0.226 | 0.444 | Harp C#4(L):-1 · 0.005초 |
| j-comeback | — | 0.148 | 0.243 | Harp G#3(L):1 · 0.172초 |
| j-contract | — | 0.221 | 0.317 | Glocken C9:0 · 3.974초 |
| j-day-end | — | 0.24 | 0.51 | Rhodes C6(L):0 · 0.756초 |
| j-day-start | — | 0.292 | 0.396 | Marimba C 7(L):0 · 2.732초 |
| j-debut-fanfare | — | 0.19 | 0.385 | Brass Section F5:0 · 0.005초 |
| j-eval-reveal | — | 0.158 | 0.269 | Brass Section C4:0 · 1.806초 |
| j-first-place | — | 0.161 | 0.393 | Brass Section C5:0 · 0.005초 |
| j-memory | — | 0.199 | 0.463 | Music Box G8:0 · 1.79초 |
| j-news | — | 0.175 | 0.349 | Brass Section F5:-1 · 0.005초 |
| j-small-win | — | 0.145 | 0.731 | Pizz D6(L):-2 · 0.005초 |
| j-soft-fail | — | 0.258 | 0.446 | Finger Bass G5:2 · 1.556초 |
| j-suspense | — | 0.182 | 0.286 | Strings C#4L:2 · 0.005초 |
| j-week-start | — | 0.185 | 0.359 | Std Kick 5(L):0 · 4.188초 |
| meeting | 0.9987 | 0.24 | 0.584 | Acoustic Bass C3:0 · 3.939초 |
| night | 0.9982 | 0.661 | 0.408 | Harp C#4(L):-1 · 4.546초 |
| practice | 0.9987 | 0.266 | 0.497 | Rhodes C5(L):2 · 5.961초 |
| report | 0.999 | 0.342 | 0.618 | Rhodes C5(L):0 · 4.157초 |
| rest | 0.9981 | 0.313 | 0.56 | Rhodes C5(L):0 · 7.708초 |
| stage | 0.9961 | 0.415 | 0.392 | Steel B4:2 · 4.786초 |
| tense | 0.9988 | 0.439 | 0.456 | Pizz E4(L):-1 · 2.392초 |
| theme-doha | — | 0.246 | 0.315 | Finger Bass GO:-2 · 8.344초 |
| theme-junhee | — | 0.237 | 0.485 | Clap(L):0 · 8.105초 |
| theme-seungjae | — | 0.303 | 0.499 | Finger Bass GO:2 · 0.005초 |
| theme-taegeon | — | 0.247 | 0.305 | Finger Bass GO:-2 · 1.633초 |
| title | 0.9983 | 0.631 | 0.373 | Finger Bass GO:2 · 4.92초 |

**다음 확인** — 원본 렌더링 작업에서 참조한 사운드폰트 경로·버전, 악기별 프로그램 번호, 직접 합성 여부를 파일명에 맞춰 기록한다. 예컨대 j-small-win은 위 위치에서 피치카토 후보를 먼저 대조한다. 후보명이 실제 사용 기록과 일치하기 전까지 출시 크레딧에 곡별 악기명을 추가하지 않는다.

## 4. 출시 후 점검 순서

각 플랫폼의 첫 공개, 업데이트, 음원 교체, 권리 문의 접수 때 아래 목록을 복사한다. 마켓별 빌드가 다르면 행을 분리한다.

- [ ] 버전·빌드·커밋·배포일과 확인자를 기록한다. 실제 설치본 또는 배포 폴더에서 파일 목록과 SHA-256을 추출해 직전 버전과 비교한다.
- [ ] 새 파일과 이름이 같은 교체 파일의 원본, 제작 세션, 샘플 팩·버전, 허가문, 편집 내용을 대조한다. 패키지 안의 SF2·SFZ·WAV·압축 파일도 확인한다.
- [ ] 웹·iOS·Android 각각에서 사용자가 크레딧을 찾을 수 있는지 확인한다. 저작자, 작품명, 출처, 링크, 편집 설명, 필요 시 동봉한 전문을 실제 화면과 대조한다.
- [ ] 이전 버전에서 업데이트한 뒤와 새로 설치한 뒤를 비교한다. 캐시를 거쳐도 최신 고지가 열리고 구버전 파일이 남지 않는지 확인한다.
- [ ] 화면 캡처, 파일 대조 결과, 검토한 라이선스 버전과 수정 PR을 연결한다. 비공개 영수증·계약 원문은 공개 저장소에 올리지 않는다.
- [ ] 모든 사용 재료의 근거와 출시본 고지 확인이 끝난 경우에만 PROJECT 26③을 완료로 바꾼다. 실기기 음량 검수 27③은 따로 관리한다.

### 파일 변경 확인 예시

동일한 디렉터리 구조를 가진 Linux 배포 폴더에서 실행한다. 두 목록은 각각 해당 버전에서 만든다. 해시가 바뀌면 재인코딩인지 원본 교체인지 제작 기록으로 확인한다.

```sh
(cd "$PREVIOUS_BUILD/audio" && find . -type f -print0 | LC_ALL=C sort -z | xargs -0 -r sha256sum) > previous.sha256
(cd "$CURRENT_BUILD/audio" && find . -type f -print0 | LC_ALL=C sort -z | xargs -0 -r sha256sum) > current.sha256
diff -u previous.sha256 current.sha256
```

### 누락이 발견되면

1. 배포 버전과 해당 파일, 확인 당시 고지 화면을 기록한다. 사용 근거가 불분명하면 해당 음원의 추가 배포를 보류하고 사용 범위를 확인한다.
2. 표기 누락은 해당 화면·동봉 문서·홍보물에서 수정한다. 사용 허가를 확인할 수 없다면 영향을 받는 음원을 비활성화하거나 교체한다.
3. 수정 빌드와 기존 사용자 업데이트 경로를 재검사한다. 이미 배포한 버전의 권리 문제가 남으면 권리자 또는 법률 담당자에게 확인하고 해결 근거를 남긴다.

### 점검 이력

| 날짜 | 대상·버전 | 근거 | 결과와 다음 조치 | 담당 |
|---|---|---|---|---|
| 2026-12-21 | 저장소 b3cab59e | 위 파일 대조표와 라이선스 원문 | 44개 대조. 기본 12곡의 개별 배정, 테마·징글 18개의 악기 출처 및 출시 화면 확인 필요 | Codex |
| YYYY-MM-DD | 플랫폼·빌드 번호 | 해시 목록·고지 캡처·수정 PR | 통과 / 보류 / 수정 후 재확인 | 확인자 |
