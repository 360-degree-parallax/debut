import { expect, it, vi } from 'vitest';
import { sendReport, type Report } from '../src/feedback';

const sample: Report = {
  reportId:'95d8f157-5cfa-4af0-942d-c0eb2a312855', message:'글자가 잘려요.', category:'layout', page:'link', scene:'d1.dm',
  device:{model:'iPhone',source:'browser'}, screen:{width:390,height:844}, viewport:{width:844,height:390},
  gameViewport:{width:844,height:390}, orientation:'landscape', dpr:3, build:'ab123',
};
const api = new URL('https://feedback.example/api/reports');

it.each([400, 413])('첨부 요청이 %i로 거절되면 자동 재전송 없이 해제를 안내한다', async status => {
  const fetcher = vi.fn(async (_url: URL | RequestInfo, _init?: RequestInit) => new Response(null, {status}));
  await expect(sendReport(api, {...sample, screenshot:'UklGRg=='}, fetcher)).rejects.toMatchObject({kind:'attachment'});
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(fetcher.mock.calls[0]?.[1]?.headers).toEqual({'Content-Type':'application/json; capture=webp'});
  await expect(sendReport(api, sample, fetcher)).rejects.toMatchObject({kind:'invalid'});
  expect(JSON.parse(String(fetcher.mock.calls[1]?.[1]?.body))).not.toHaveProperty('screenshot');
});
