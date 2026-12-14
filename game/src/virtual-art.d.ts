declare module 'virtual:art' {
  /** public/ 기준 그림 경로(roster/pixel/** · scene/*). tools/art-plugin.mjs가 빌드 때 만듦. */
  const list: string[];
  export default list;
}

declare module 'virtual:bgm' {
  /** public/ 기준 배경음 경로(audio/** 의 ogg · mp3). tools/art-plugin.mjs가 빌드 때 만듦. */
  const list: string[];
  export default list;
}

declare module 'virtual:art-sm' {
  /** 작은 판이 있는 그림: public/ 기준 원본 경로 → `이름.sm.webp`의 너비(px). tools/art-plugin.mjs가 빌드 때 만듦(만드는 법 tools/make-small-images.py). */
  const widths: Record<string, number>;
  export default widths;
}
