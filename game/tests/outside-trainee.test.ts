// 연습생 다섯 사람(윤경원 · 고민석 · 장무혁 · 박기태 · 윤진혁)의 이야기
import { person } from './outside-live';

for (const who of ['T11', 'T15', 'T16', 'T19', 'T22'] as const) person(who);
