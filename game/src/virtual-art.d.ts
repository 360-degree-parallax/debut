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
