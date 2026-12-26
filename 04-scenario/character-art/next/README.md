# 멤버 새 그림 넣는 곳 (DEC-253)

여기 둔 파일은 게임에 배포되지 않습니다. 다 그린 뒤 한 번에 바꿉니다.

- `half/{T01}-{base|practice|home}-{A0..C3}.png`　반신 원본. 투명 배경, 그 멤버의 A0와 같은 크기 · 같은 얼굴 위치.
- `scenes/<game/public 아래 경로 그대로>`　장면 그림. 예: `scenes/art/story/bday-T01.webp`.
- 그릴 목록 · 파일 이름: [지도](../../../game/docs/assets/member-art-map.md)

```bash
cd game
python3 tools/member-art.py --check   # 빠진 것 · 잘못된 것
python3 tools/member-art.py --map     # 지도 다시 만들기
python3 tools/member-art.py --apply   # 바꾸기 (--off로 되돌림)
python3 tools/member-art.py --screens home,team,week   # 새 그림이 있는 옷만 그 화면에 먼저 (DEC-266)
```

## 대표

원본은 `next/ceo/A0.png`(1024×1536, 투명 배경). 바꾼 뒤 `cd game && python3 tools/ceo-art.py`를 돌리면 게임용 반신과 작은 얼굴이 만들어짐(DEC-304). 자르는 자리는 `game/src/ui/ceo-art.ts`.

## 연습생 20명

`next/trainees/T04~T24.webp`(1024×1536, 무손실, 흰 선 없음)는 투명 처리를 다시 한 반신 원본(DEC-313). 게임에는 작은 얼굴 `game/public/roster/pixel/portrait/`만 쓰며, 흰 선 4칸을 두른 뒤 맨 위에서 540×540을 잘라 440×440으로 줄인 것. 자르는 왼쪽 자리는 242, T11 207 · T17 52 · T24 297. T04 ~ T16 · T18 · T17 · T19도 새 그림(DEC-400)이라 T04는 (218, 11)에서 477칸, T05는 (296, 9)에서 510칸, T06은 (235, 7)에서 537칸, T07은 (254, 11)에서 485칸, T08은 (236, 8)에서 481칸, T09는 (253, 9)에서 406칸, T10는 (172, 6)에서 493칸, T11는 (252, 26)에서 464칸, T12는 (242, 0)에서 546칸, T13는 (352, 0)에서 481칸, T14는 (312, 1)에서 501칸, T15는 (335, 32)에서 481칸, T16는 (267, 0)에서 488칸, T18는 (195, 14)에서 490칸, T17는 (260, 37)에서 423칸, T19는 (326, 22)에서 508칸을 자름.

배경을 지울 때 흰색을 통째로 빼지 않기. 머리카락의 흰 빛 · 흰 머리 · 흰 옷까지 뚫림. 바깥에서 이어진 흰 곳만 지우고, 머리카락 사이 막힌 틈은 하나씩 보고 고르기.
