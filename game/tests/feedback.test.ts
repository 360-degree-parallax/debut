import { describe, expect, it, vi } from 'vitest';
import { feedbackKeyboardBox, feedbackPosition, readFeedbackSpot } from '../src/feedback-rail';
import { issueDraft, editedDevice, readReportDevice, reportEndpoint, sendReport, type Report } from '../src/feedback';

const sample: Report = {
  reportId:'95d8f157-5cfa-4af0-942d-c0eb2a312855', message:'글자가 잘려요.', category:'layout', page:'link', scene:'d1.dm',
  device:{model:'iPhone',source:'browser'}, screen:{width:390,height:844}, viewport:{width:844,height:390},
  gameViewport:{width:844,height:390}, orientation:'landscape', dpr:3, build:'ab123',
};
const api = new URL('https://feedback.example/api/reports');

describe('feedback device and private transport', () => {
  it('asks only for the browser model hint and lets the player override it', async () => {
    const getHighEntropyValues=vi.fn(async () => ({model:' Pixel 9 '}));
    const info=await readReportDevice({platform:'Linux',userAgentData:{getHighEntropyValues}});
    expect(getHighEntropyValues).toHaveBeenCalledWith(['model']);
    expect(info).toEqual({model:'Pixel 9',source:'browser'});
    expect(editedDevice(' 직접 쓴 모델 ',info)).toEqual({model:'직접 쓴 모델',source:'manual'});
    expect(editedDevice(' ',info)).toBe(info);
  });
  it('uses generic Apple families only, does not infer a model when hints are absent or blocked', async () => {
    expect(await readReportDevice({platform:'iPhone'})).toEqual({model:'iPhone',source:'browser'});
    expect(await readReportDevice({platform:'iPad'})).toEqual({model:'iPad',source:'browser'});
    expect(await readReportDevice({platform:'MacIntel'})).toEqual({model:null,source:'unavailable'});
    expect(await readReportDevice({platform:'Win32',userAgentData:{getHighEntropyValues:async () => { throw Error('denied'); }}})).toEqual({model:null,source:'unavailable'});
  });
  it('permits HTTPS and same-origin loopback, rejects missing or credentialed URL shapes', () => {
    expect(reportEndpoint('','https://game.example')).toBeNull();
    expect(reportEndpoint('/api/reports','http://127.0.0.1:9898')?.href).toBe('http://127.0.0.1:9898/api/reports');
    expect(reportEndpoint(api.href,'https://game.example')?.href).toBe(api.href);
    expect(reportEndpoint('https://person:secret@feedback.example/api/reports','https://game.example')).toBeNull();
    expect(reportEndpoint('http://feedback.example/api/reports','https://game.example')).toBeNull();
    expect(reportEndpoint(api.href+'?id=private','https://game.example')).toBeNull();
    expect(reportEndpoint('http://localhost:9999/api/reports','http://localhost:9998')).toBeNull();
  });
  it('requires a matching receipt, never attaches account cookies or a referrer', async () => {
    const fetcher = vi.fn(async (_url: URL | RequestInfo, _init?: RequestInit) => Response.json({accepted:true,id:sample.reportId},{status:201}));
    await expect(sendReport(api,sample,fetcher)).resolves.toBe(sample.reportId);
    expect(fetcher.mock.calls[0]?.[1]).toMatchObject({method:'POST',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store'});
    expect(JSON.parse(fetcher.mock.calls[0]?.[1]?.body as string)).toEqual(sample);
    await expect(sendReport(api,sample,async () => new Response('<html>unexpected</html>'))).rejects.toMatchObject({kind:'unconfirmed'});
    await expect(sendReport(api,sample,async () => Response.json({accepted:true,id:'different'}))).rejects.toMatchObject({kind:'unconfirmed'});
  });
  it('reports offline, invalid, throttled, and unconfirmed failures rather than accepting them', async () => {
    await expect(sendReport(api,sample,async () => { throw Error('offline'); })).rejects.toMatchObject({kind:'offline'});
    for (const [status,kind] of [[400,'invalid'],[413,'invalid'],[429,'busy'],[503,'unconfirmed']] as const) {
      await expect(sendReport(api,sample,async () => new Response(null,{status}))).rejects.toMatchObject({kind});
    }
  });
});


describe('floating feedback button', () => {
  it('sits at the top center and stays inside the safe edges after rotation', () => {
    expect(feedbackPosition(844,390,false,[0,34,0,0])).toMatchObject({left:396,top:0});
    expect(feedbackPosition(844,390,false,[0,0,0,34],{x:0,y:100})).toMatchObject({left:34,top:100});
    expect(feedbackPosition(390,844,true,[47,0,34,0])).toMatchObject({left:390,top:396});
    expect(feedbackPosition(390,844,true,[47,0,34,0],{x:-20,y:500}))
      .toMatchObject({left:18,top:47});
    expect(feedbackPosition(568,320,false,[0,20,10,0],{x:700,y:500}))
      .toMatchObject({left:496,top:292});
  });
  it('remembers a dragged spot and ignores broken values', () => {
    expect(readFeedbackSpot('{"x":0.5,"y":0.2}')).toEqual({x:.5,y:.2});
    for (const bad of [null,'','{','{"x":2,"y":0}','{"x":"1","y":0}','[]']) expect(readFeedbackSpot(bad)).toBeUndefined();
  });
  it('uses matching physical and game axes for the keyboard, without putting chrome over the game', () => {
    expect(feedbackKeyboardBox({width:524,height:320},{top:16,height:176},.8,false))
      .toEqual({width:655,height:220,left:0,top:20});
    expect(feedbackKeyboardBox({width:800,height:390},{top:24,height:400},.8,true))
      .toEqual({width:500,height:487.5,left:30,top:0});
    expect(feedbackKeyboardBox({width:800,height:390},{top:0,height:844},.8,true))
      .toEqual({width:1000,height:487.5,left:0,top:0});
  });
});

it('비공개 이슈 링크에는 화면 정보만 넣고 본문과 기종은 복사한다',()=>{
 const d=issueDraft(sample,'layout',sample.message,sample.device.model);
 const url=new URL(d.url);
 expect(url.origin+url.pathname).toBe('https://github.com/360-degree-parallax/debut-feedback/issues/new');
 expect(url.searchParams.get('title')).toContain('d1.dm');
 expect(url.searchParams.get('body')).toContain('844×390');
 expect(decodeURIComponent(d.url)).not.toContain(sample.message);
 expect(d.url).not.toContain('iPhone');
 expect(d.copy).toContain(sample.message);
 expect(d.copy).toContain('iPhone');
});
