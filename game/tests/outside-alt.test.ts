// ALT+1 네 사람(한지율 · 여준서 · 맹지후 · 이범진)의 이야기
import { person } from './outside-live';

for (const who of ['T07', 'T18', 'T21', 'T24'] as const) person(who);
