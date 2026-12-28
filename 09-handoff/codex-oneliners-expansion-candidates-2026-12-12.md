# 관계 한줄평 추가 후보 29종 — Claude 구조 요청

**현행 대조**　[관계 코드](../game/src/core/relations.ts)

기존 87개는 별도 codex/text-2026-12-12-oneliners에 반영. tests/text.test.ts가 정확히 87개를 요구하며 Codex는 테스트 변경 금지이므로 후보는 아직 game/data에 넣지 않음. Claude가 확장 승인 및 테스트 기대값 116개/기억형29/기본형87 조정 후 아래 배열을 기존 배열 끝에 추가. 기존 ID·조건 유지. 

```json
[
  {
    "id": "T3-REL-MGR-037",
    "target": "manager",
    "state": "유대",
    "band": "가드_낮음",
    "memory_any": [],
    "text": "{이름:은/는} 나를 믿고 마음도 편히 두는 듯하다.",
    "weight": 1
  },
  {
    "id": "T3-REL-MGR-038",
    "target": "manager",
    "state": "유대",
    "band": "가드_보통",
    "memory_any": [],
    "text": "{이름:은/는} 내 결정에 기대면서도 망설이는 구석이 있다.",
    "weight": 1
  },
  {
    "id": "T3-REL-MGR-039",
    "target": "manager",
    "state": "유대",
    "band": "가드_높음",
    "memory_any": [],
    "text": "{이름:은/는} 나를 믿고 싶지만 아직 마음에 걸리는 듯하다.",
    "weight": 1
  },
  {
    "id": "T3-REL-MGR-040",
    "target": "manager",
    "state": "존중",
    "band": "가드_낮음",
    "memory_any": [],
    "text": "{이름:은/는} 사적인 거리보다 일에서의 믿음이 크다.",
    "weight": 1
  },
  {
    "id": "T3-REL-MGR-041",
    "target": "manager",
    "state": "존중",
    "band": "가드_보통",
    "memory_any": [],
    "text": "{이름:은/는} 일에서는 믿어도 마음까지 맡기지는 않는다.",
    "weight": 1
  },
  {
    "id": "T3-REL-MGR-042",
    "target": "manager",
    "state": "존중",
    "band": "가드_높음",
    "memory_any": [],
    "text": "{이름:은/는} 일을 맡기면서도 내 의도를 경계하는 듯하다.",
    "weight": 1
  },
  {
    "id": "T3-REL-MGR-043",
    "target": "manager",
    "state": "애착",
    "band": "가드_낮음",
    "memory_any": [],
    "text": "{이름:은/는} 내 결정보다 내 곁을 편하게 여기는 듯하다.",
    "weight": 1
  },
  {
    "id": "T3-REL-MGR-044",
    "target": "manager",
    "state": "애착",
    "band": "가드_보통",
    "memory_any": [],
    "text": "{이름:은/는} 내게 기대고 싶어도 마음을 다 열진 못한다.",
    "weight": 1
  },
  {
    "id": "T3-REL-MGR-045",
    "target": "manager",
    "state": "애착",
    "band": "가드_높음",
    "memory_any": [],
    "text": "{이름:은/는} 가까워지고 싶은 마음과 불편함이 함께인 듯하다.",
    "weight": 1
  },
  {
    "id": "T3-REL-MGR-046",
    "target": "manager",
    "state": "무관심",
    "band": "가드_낮음",
    "memory_any": [],
    "text": "{이름:은/는} 아직 내게 특별히 기대하는 것이 없는 듯하다.",
    "weight": 1
  },
  {
    "id": "T3-REL-MGR-047",
    "target": "manager",
    "state": "무관심",
    "band": "가드_보통",
    "memory_any": [],
    "text": "{이름:은/는} 나와 가까워지는 일에 아직 조심스럽다.",
    "weight": 1
  },
  {
    "id": "T3-REL-MGR-048",
    "target": "manager",
    "state": "무관심",
    "band": "가드_높음",
    "memory_any": [],
    "text": "{이름:은/는} 나와 거리를 두는 쪽이 마음 편한 듯하다.",
    "weight": 1
  },
  {
    "id": "T3-REL-PAIR-037",
    "target": "pair",
    "state": "골든 듀오",
    "band": "크랙_낮음",
    "memory_any": [],
    "text": "{이름A}, {이름B}: 같이 설 때 더 빛나는 경쟁 관계다.",
    "weight": 1
  },
  {
    "id": "T3-REL-PAIR-038",
    "target": "pair",
    "state": "골든 듀오",
    "band": "크랙_보통",
    "memory_any": [],
    "text": "{이름A}, {이름B}: 좋은 호흡과 미묘한 견제가 함께 있다.",
    "weight": 1
  },
  {
    "id": "T3-REL-PAIR-039",
    "target": "pair",
    "state": "골든 듀오",
    "band": "크랙_높음",
    "memory_any": [],
    "text": "{이름A}, {이름B}: 무대에서 맞는 호흡과 달리 사이는 위태롭다.",
    "weight": 1
  },
  {
    "id": "T3-REL-PAIR-040",
    "target": "pair",
    "state": "소울메이트",
    "band": "크랙_낮음",
    "memory_any": [],
    "text": "{이름A}, {이름B}: 함께 일하는 데 큰 긴장이 없는 조합이다.",
    "weight": 1
  },
  {
    "id": "T3-REL-PAIR-041",
    "target": "pair",
    "state": "소울메이트",
    "band": "크랙_보통",
    "memory_any": [],
    "text": "{이름A}, {이름B}: 경쟁보다는 작은 마찰을 살피는 편이 좋겠다.",
    "weight": 1
  },
  {
    "id": "T3-REL-PAIR-042",
    "target": "pair",
    "state": "소울메이트",
    "band": "크랙_높음",
    "memory_any": [],
    "text": "{이름A}, {이름B}: 무대의 호흡만으로는 사이가 풀리지 않는다.",
    "weight": 1
  },
  {
    "id": "T3-REL-PAIR-043",
    "target": "pair",
    "state": "라이벌",
    "band": "크랙_낮음",
    "memory_any": [],
    "text": "{이름A}, {이름B}: 서로가 성과를 의식하는 경쟁 관계다.",
    "weight": 1
  },
  {
    "id": "T3-REL-PAIR-044",
    "target": "pair",
    "state": "라이벌",
    "band": "크랙_보통",
    "memory_any": [],
    "text": "{이름A}, {이름B}: 경쟁과 협업의 경계가 조금 위태롭다.",
    "weight": 1
  },
  {
    "id": "T3-REL-PAIR-045",
    "target": "pair",
    "state": "라이벌",
    "band": "크랙_높음",
    "memory_any": [],
    "text": "{이름A}, {이름B}: 서로를 강하게 의식해 마찰이 걱정된다.",
    "weight": 1
  },
  {
    "id": "T3-REL-PAIR-046",
    "target": "pair",
    "state": "비즈니스",
    "band": "크랙_낮음",
    "memory_any": [],
    "text": "{이름A}, {이름B}: 경쟁도 협력도 아직 뚜렷하지 않다.",
    "weight": 1
  },
  {
    "id": "T3-REL-PAIR-047",
    "target": "pair",
    "state": "비즈니스",
    "band": "크랙_보통",
    "memory_any": [],
    "text": "{이름A}, {이름B}: 함께 맡은 일에선 서로의 몫을 살펴야 한다.",
    "weight": 1
  },
  {
    "id": "T3-REL-PAIR-048",
    "target": "pair",
    "state": "비즈니스",
    "band": "크랙_높음",
    "memory_any": [],
    "text": "{이름A}, {이름B}: 경쟁과 별개로 함께 일하는 데 어려움이 있다.",
    "weight": 1
  },
  {
    "id": "T3-REL-COM-016",
    "target": "company",
    "state": "이탈",
    "band": "로열_이탈",
    "memory_any": [],
    "text": "{이름:은/는} 이곳보다 다른 길에 마음이 기운 듯하다.",
    "weight": 1
  },
  {
    "id": "T3-REL-COM-017",
    "target": "company",
    "state": "고민",
    "band": "로열_고민",
    "memory_any": [],
    "text": "{이름:은/는} 이 회사에 남을 이유를 다시 살피는 듯하다.",
    "weight": 1
  },
  {
    "id": "T3-REL-COM-018",
    "target": "company",
    "state": "유보",
    "band": "로열_유보",
    "memory_any": [],
    "text": "{이름:은/는} 회사와 함께할 미래를 아직 확신하지 못한다.",
    "weight": 1
  },
  {
    "id": "T3-REL-COM-019",
    "target": "company",
    "state": "잔류",
    "band": "로열_잔류",
    "memory_any": [],
    "text": "{이름:은/는} 이곳에서 더 해 보고 싶은 마음이 큰 듯하다.",
    "weight": 1
  },
  {
    "id": "T3-REL-COM-020",
    "target": "company",
    "state": "정착",
    "band": "로열_정착",
    "memory_any": [],
    "text": "{이름:은/는} 다른 곳보다 이 회사에서의 미래를 바라는 듯하다.",
    "weight": 1
  }
]
```
