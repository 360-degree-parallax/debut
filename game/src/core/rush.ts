import {DB} from './stat';

/**
 * 툴에서 기간(until)을 정해 옮긴 것의 끝 날. 그 밖은 모두 같은 큰 값이라 차례가 전과 같다.
 * 간격을 두고 하나씩 뽑는 곳은 기간 안에 못 뽑히면 끝내 안 나오므로, 끝이 가까운 것부터 뽑는다.
 */
export const rush=(ev:string)=>DB.marks[ev+'#main']?.at?.until??1e9;
