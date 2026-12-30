// 런 온 레드와 ±0 네 사람(최원석 · 황인성 · 윤상길 · 이서강)의 이야기
import { person } from './outside-live';

for (const who of ['T13', 'T17', 'T08', 'T23'] as const) person(who);
