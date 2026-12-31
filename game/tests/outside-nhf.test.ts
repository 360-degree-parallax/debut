// NHF 네 사람(탁이현 · 신동혁 · 염재오 · 문준영)의 이야기. 채이든은 outside-friends에서 본다
import { person } from './outside-live';

for (const who of ['T04', 'T06', 'T09', 'T14'] as const) person(who);
