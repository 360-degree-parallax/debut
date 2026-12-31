/** 원고 한 줄 = 「화자: 말」 또는 지문. 운영 창에서 읽을 글로 잇는다. */
export const prose=(lines:readonly string[])=>lines.map(x=>x.replace(/^(\S+): /,'$1　')).join('\n')
