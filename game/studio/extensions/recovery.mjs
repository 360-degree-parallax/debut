// 실패 뒤 회복(#511에서 개인 기억 몫만). 원본이 없는 브랜치에서는 칸을 만들지 않는다.
export function register({ config, number }) {
  if (!config('recovery')) return
  const add = (path, label, max, min = 0) => number('recovery', path, '실패 뒤 회복', label, min, max)
  add(['days'], '부담이 남는 기간 (일)', 28, 1)
  add(['mental'], '이 값 미만이면 쉬고 싶어 함 (멘탈)', 100)
  add(['pressure'], '부담이 남은 멤버의 감점 (%p)', 20)
  add(['ready'], '준비된 멤버의 가산 (%p)', 20)
}
