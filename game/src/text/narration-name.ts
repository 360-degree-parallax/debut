// 첫 팀 지문 전용. 대사·인용·사용자 이름과 원화 키는 원본을 유지한다.
const names: Record<string, string> = { 승재: '표승재', 태건: '진태건', 도하: '남도하', 준희: '안준희' };

export function narrationName(text: string): string {
  return text.replace(/“[^”]*”|‘[^’]*’|「[^」]*」|『[^』]*』|〈[^〉]*〉|"[^"]*"|(^|[^가-힣A-Za-z0-9_])(승재|태건|도하|준희)([가-힣]*)/gu, (all: string, space: string, name: string, tail: string) => {
    if (!name || !/^(?:|가|이|을|를|은|는|한테서|에게서|에게도|한테도|부터|한테만|의|와|과|랑|이랑|도|만|까지도|까지|였다|이었다|이였다|이고|이도|이가|이는|이한테서|이한테로|이한테라도|이를|이까지|라는|으로|이하고|쪽|보다|한테|에게|이한테|이야말로|와의|과의|이라|처럼|마저|밖에|한텐|에게는|로|라서|까지는|보다는)$/.test(tail)) return all;
    const particle = name === '태건' ? tail.replace(/^이가$/, '이').replace(/^이는$/, '은').replace(/^이를$/, '을').replace(/^이(?=한테|하고|도|까지)/, '').replace(/^이였다$/, '이었다') : tail;
    return space + names[name]! + particle;
  });
}
