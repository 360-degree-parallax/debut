import type { ComponentChildren, JSX } from 'preact';
import { useId, useLayoutEffect, useRef } from 'preact/hooks';

type Children = { children: ComponentChildren };
type Action = Omit<JSX.IntrinsicElements['button'], 'class' | 'className'> & {
  variant?: 'primary' | 'secondary' | 'quiet' | 'accent' | 'inherit';
  class?: string;
};

// inherit keeps screen-specific colors and typography while enforcing target size.
export function Button({variant='secondary', class: cls='', ...props}: Action) {
  return <button type="button" {...props} class={['ds-hit', variant==='inherit'?'':'ds-button ds-'+variant,cls].filter(Boolean).join(' ')}/>;
}

export function IconButton({label,children,...props}: Omit<Action,'aria-label'> & Children & {label:string}) {
  return <Button variant="quiet" {...props} aria-label={label}><span aria-hidden="true">{children}</span></Button>;
}

export function CheckRow({checked,onChange,children,disabled}:Children & {
  checked:boolean; onChange:(checked:boolean)=>void; disabled?:boolean
}) {
  return <label class="ds-check"><input type="checkbox" checked={checked} disabled={disabled}
    onChange={e=>onChange(e.currentTarget.checked)}/><span>{children}</span></label>;
}

export function Sheet({label,onDismiss,children,class:cls=''}:Children & {
  label:string; onDismiss:()=>void; class?:string
}) {
  const dialog=useRef<HTMLDialogElement>(null);
  useLayoutEffect(()=>{
    const el=dialog.current!;
    const opener=document.activeElement;
    el.showModal();
    return ()=>{
      el.close();
      if(opener instanceof HTMLElement && opener.isConnected) opener.focus({preventScroll:true});
    };
  },[]);
  return <dialog ref={dialog} aria-label={label} class={'ds-sheet '+cls}
    onKeyDown={e=>{
      if(e.key!=='Tab' || e.defaultPrevented) return;
      const el=e.currentTarget;
      const stops=Array.from(el.querySelectorAll<HTMLElement>('button,input,a[href],textarea,select,summary,[tabindex]'))
        .filter(node=>node.tabIndex>=0 && !node.matches(':disabled') && !node.closest('[inert]') && node.getClientRects().length && getComputedStyle(node).visibility==='visible');
      const first=stops[0], last=stops[stops.length-1];
      if(!first || !last) { e.preventDefault(); return; }
      if(document.activeElement===(e.shiftKey?first:last) || document.activeElement===el) {
        e.preventDefault();
        (e.shiftKey?last:first).focus();
      }
    }}
    onCancel={e=>{e.preventDefault();onDismiss()}}
    onClick={e=>{
      if(e.target!==e.currentTarget) return;
      const r=e.currentTarget.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>=r.right||e.clientY<r.top||e.clientY>=r.bottom) onDismiss();
    }}>{children}</dialog>;
}

// Service tabs share one live panel. The catalogue can also keep each panel mounted.
export function useTabs<T extends string>(values:readonly T[], value:T, select:(v:T)=>void, separate=false) {
  const prefix=useId();
  const panelId=(v:T)=>separate ? prefix+'-panel-'+v : prefix+'-panel';
  const tabId=(v:T)=>prefix+'-tab-'+v;
  function button(v:T) {
    return {
      role:'tab' as const, id:tabId(v), 'aria-selected':value===v, 'aria-controls':panelId(v),
      tabIndex:value===v?0:-1, onClick:()=>select(v),
      onKeyDown:(e:KeyboardEvent)=>{
        if(e.altKey || e.ctrlKey || e.metaKey || !values.length) return;
        const n=values.length, i=values.indexOf(v);
        const to=({Home:0,End:n-1,ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n} as Record<string,number>)[e.key];
        if(typeof to!=='number') return;
        e.preventDefault();
        const next=values[to]!;
        select(next);
        document.getElementById(tabId(next))?.focus();
      }
    };
  }
  const panel=(v:T=value)=>({id:panelId(v),role:'tabpanel' as const,'aria-labelledby':tabId(v),tabIndex:0});
  return {button,panel};
}

export function Tabs({label,items,value,onSelect}:{
  label:string; items:readonly {id:string;label:string;panel:ComponentChildren}[];
  value:string; onSelect:(id:string)=>void
}) {
  const ids=items.map(t=>t.id);
  const active=ids.includes(value)?value:ids[0]??'';
  const tabs=useTabs(ids,active,onSelect,true);
  return <>
    <div role="tablist" class="ds-tabs" aria-label={label}>
      {items.map(({id,label:name})=><Button variant="inherit" key={id} {...tabs.button(id)}>{name}</Button>)}
    </div>
    {items.map(({id,panel})=><div key={id} {...tabs.panel(id)} hidden={id!==active}>{panel}</div>)}
  </>;
}

export function Field({label,hint,error,type='text',compact,...props}: Omit<JSX.IntrinsicElements['input'],'id'|'role'|'type'|'list'> & {
  label:string; hint?:string; error?:string; type?:'text'|'search'; compact?:boolean
}) {
  const id=useId();
  return <div class="ds-field">
    {!compact && <label for={id}>{label}</label>}
    {type==='search' ? <input type="search" aria-label={compact?label:undefined} {...props} id={id} aria-invalid={!!error} aria-describedby={hint||error?id+'-hint':undefined}/>
      : <input type="text" aria-label={compact?label:undefined} {...props} id={id} aria-invalid={!!error} aria-describedby={hint||error?id+'-hint':undefined}/>}
    {(!compact||error||hint)&&<small id={id+'-hint'} aria-live="polite">{error||hint}</small>}
  </div>;
}

export function Card({children,class:cls=''}:Children & {class?:string}) {
  return <div class={('ds-card '+cls).trim()}>{children}</div>;
}

export function Notice({children,tone='info'}:Children & {tone?:'info'|'warning'|'blocked'}) {
  return <div class={'ds-notice ds-'+tone} role={tone==='blocked'?'alert':'status'}>{children}</div>;
}

// Keep mounted for live announcements. The caller owns the lifetime of the message.
export function Toast({message}:{message:string}) {
  return <div class="ds-toast" role="status" aria-atomic="true">{message}</div>;
}
