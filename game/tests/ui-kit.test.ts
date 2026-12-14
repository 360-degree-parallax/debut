import {describe, expect, it, vi} from 'vitest';
import { Button, CheckRow, IconButton, Notice, Toast } from '../src/ui/kit';
import order from '../src/ui/css-order.ts?raw';

describe('공통 UI',()=>{
  it('기본 버튼은 폼 제출 없이 동작하고 화면 고유 클래스와 상태를 유지한다',()=>{
    const onClick=vi.fn();
    const b=Button({variant:'inherit',class:'pf-start',onClick,disabled:true,children:'시작'});
    expect(b.type).toBe('button');
    expect(b.props).toMatchObject({class:'ds-hit pf-start',type:'button',disabled:true,onClick});
    expect(Button({type:'submit'}).props.type).toBe('submit');
  });
  it('아이콘은 글리프와 읽어 줄 이름을 분리한다',()=>{
    const b=IconButton({label:'연습 아래로',children:'↓',disabled:true});
    expect(b.props['aria-label']).toBe('연습 아래로');
    expect(b.props.children.props['aria-hidden']).toBe('true');
    expect(b.props.disabled).toBe(true);
  });
  it('라벨과 기본 체크박스가 하나의 값을 전달한다',()=>{
    const change=vi.fn();
    const c=CheckRow({checked:false,onChange:change,children:'확인'});
    expect(c.type).toBe('label');
    const input=c.props.children[0];
    expect(input.props).toMatchObject({type:'checkbox',checked:false});
    input.props.onChange({currentTarget:{checked:true}});
    expect(change).toHaveBeenCalledExactlyOnceWith(true);
  });
  it('실행 차단만 즉시 알리고 일반 상태와 토스트는 순서대로 읽는다',()=>{
    expect(Notice({tone:'blocked',children:'잠김'}).props.role).toBe('alert');
    expect(Notice({tone:'warning',children:'주의'}).props.role).toBe('status');
    expect(Toast({message:'완료'}).props.role).toBe('status');
  });
  it('화면용 스타일이 먼저 로드되고 버튼 변형마다 공통 터치 클래스가 있다',()=>{
    expect(order).toContain('monthreport.css');
    expect(order.indexOf('kit.css')).toBeGreaterThan(order.indexOf('monthreport.css'));
    for(const variant of ['primary','secondary','accent','quiet','inherit'] as const){
      expect(Button({variant}).props.class.split(' ')).toContain('ds-hit');
    }
  });
});
