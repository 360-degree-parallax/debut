// 실제 원고의 평가 진행률과 독립적으로 미평가·재검토 상태를 재현한다.
export function qualityFixture(body, change) {
  return body.toString('utf8').replace(/(<script type="application\/json" id="data">)([^<]+)(<\/script>)/, (_, head, json, tail) => {
    const data = JSON.parse(json);
    change(data);
    return head + JSON.stringify(data).replaceAll('<', '\\u003c') + tail;
  });
}
