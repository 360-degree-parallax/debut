# 첫 팀과 대표의 얼굴 기준

**현행 대조**　[도트 전신 폐지 DEC-224](../../../06-decisions/decision-log.md)

- 첫 팀 네 명은 [캐릭터 바이블의 기본 인장](../../../04-scenario/first-team-character-bible.md#faces)을 따른다. [프로필](../../data/roster-profile.json)의 `portrait`가 가리키는 `public/roster/pixel/portrait/{id}.webp`가 원본이다. 보조 표정이나 전신 도트에서 얼굴을 역으로 정하지 않는다.
- 게임에서 쓰는 상반신은 2026-12-21 승인본 `public/roster/pixel/vn-1221/{id}.png`(대표는 `ceo.png`), 대표의 작은 얼굴은 `public/roster/pixel/npc/ceo.webp`다. 새 컷은 이 그림의 머리 · 얼굴형 · 의상에 맞춘다. 표정은 승인 기본 얼굴 하나를 쓴다.
- 첫 팀 외형 명세에는 **눈색과 의상**을 반드시 적는다. [멤버별 기본 착장과 눈색](../../../04-scenario/first-team-character-bible.md#faces)을 원본으로 삼고, 의상이 달라지면 해당 장면에서 보이는 상의·깃·소매·소품을 기록한다.
- 대표의 옛 기본 컷(`roster/pixel/npc-bust/ceo/`)은 2026-12-21 승인본과 2026-12-22 사용자 요청으로 대체했다. 화면에서 부르지 않는다. 화면 코드의 새 그림 경로는 [new-art.ts](../../src/ui/new-art.ts)에 모았다.

2026-12-16 · 사용자 지정에 따라 첫 팀의 얼굴 기준을 상반신 기본 컷에서 96×96 인장으로 변경했다. 얼굴을 다시 그릴 때는 바이블의 멤버별 구분점과 대조한다.
