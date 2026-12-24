import { memberSwap } from '../member-art';
import type { Cut, Purchase } from '../../core/pulsePhotos';
const img = (key: string) => memberSwap('./roster/pixel/portrait/' + key + '.webp');
export const samples: Cut[] = [
  {
    id: 'Py7aQ2mL',
    member: 'T01',
    name: '표승재',
    title: '오늘의 출석 사진',
    caption: '오늘은 일찍 왔어요. 머리도 제가 해봤는데 어때요?',
    alt: '검은 연습복 차림의 표승재 도트 초상',
    paid: false,
    preview: img('T01'),
    original: img('T01'),
  },
  {
    id: 'Q8sV2nLa',
    member: 'T04',
    name: '탁이현',
    title: '웃지 않기로 했는데',
    caption: '사진 찍을 때 웃지 말라고 하니까 더 웃기더라고요ㅎㅎ',
    alt: '탁이현의 웃는 표정 도트 카드',
    paid: true,
    preview: img('T04'),
    product: 'test_smile',
  },
];
export function testStore(): Purchase {
  const key = 'debut.pulse.sandbox.v1';
  return {
    async list() {
      return localStorage.getItem(key) === '1' ? ['test_smile'] : [];
    },
    async quote() {
      return '체험용 · 실제 결제 없음';
    },
    async buy(product) {
      if (product !== 'test_smile') throw Error();
      localStorage.setItem(key, '1');
      return 'confirmed';
    },
    async original(product) {
      if (product !== 'test_smile' || localStorage.getItem(key) !== '1') throw Error();
      return img('T04-smile');
    },
  };
}
