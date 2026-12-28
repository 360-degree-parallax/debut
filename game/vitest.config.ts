import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

// 시험 설정은 여기 한 곳(vite.config.ts는 빌드 전용).
export default mergeConfig(viteConfig, defineConfig({
  test: {
    testTimeout: 20000, // 시뮬 시험이 컴퓨터가 붐빌 때 기본 5초를 넘김
    include: ['tests/**/*.test.ts'],
    setupFiles: ['tests/setup-bond.ts'],
    // 파일마다 모듈을 새로 읽지 않음(약 6초 절약). 3번 연속 같은 개수로 통과 확인.
    // 시험이 공유 모듈 상태(RULES 등)를 바꾸면 파일 순서에 따라 실패할 수 있으니, 그럴 땐 그 시험이 끝에서 원래대로 되돌릴 것.
    isolate: false,
  },
}));
