import { useLayoutEffect, useRef } from 'preact/hooks';

// Keep leaves inactive services mounted. Only the foreground service owns Back.
type Scope = 'today'|'chat'|'pulse'|'mail'|'me'|'note'|'store'|'overlay';
type Layer = { scope:Scope; depth:number; back:()=>void };
const layers = new Set<Layer>();
let service = 'today';
let sync = () => {};
function current() {
  let best:Layer|undefined;
  for (const l of layers) {
    if (l.scope !== service && l.scope !== 'overlay') continue;
    if (!best || best.depth <= l.depth) best=l;
  }
  return best;
}

export function useBack(scope:Scope, back:(()=>void)|undefined, depth=1) {
  const latest=useRef(back);
  latest.current=back;
  const active=!!back;
  useLayoutEffect(()=>{
    if (!active) return;
    const layer={scope,depth,back:()=>latest.current?.()};
    layers.add(layer);
    sync();
    return ()=>{ layers.delete(layer); sync(); };
  },[scope,active,depth]);
}

export function useNavigation(tab:string) {
  useLayoutEffect(()=>{ service=tab; sync(); },[tab]);
  useLayoutEffect(()=>{
    // One same-document entry for the whole stack. Re-arm after each user Back
    // only if a parent remains. UI closes must not pop the parent as well.
    const marker='debutLayer';
    let armed=!!history.state?.[marker], unwinding=false, pending=false, live=true;
    const dialogs:HTMLDialogElement[]=[];
    const top=()=>dialogs.slice().reverse().find(d=>d.open && d.isConnected);
    function schedule() {
      if (pending || !live) return;
      pending=true;
      queueMicrotask(()=>{
        pending=false;
        if (!live || unwinding) return;
        // Mandatory tutorial dialogs have no dismiss action. Never trap browser Back there.
        const dialog=top();
        const needed=dialog ? !dialog.matches('.fw8-dialog,.fw8-night') : !!current();
        if (needed && !armed) {
          history.pushState({...history.state,[marker]:true},'');
          armed=true;
        } else if (!needed && armed && history.state?.[marker]) {
          unwinding=true;
          history.back();
        }
      });
    }
    sync=schedule;
    const refresh=()=>{
      for(let i=dialogs.length-1;i>=0;i--) if(!dialogs[i]!.isConnected || !dialogs[i]!.open) dialogs.splice(i,1);
      for(const d of document.querySelectorAll<HTMLDialogElement>('dialog[open]')) {
        if (!dialogs.includes(d)) dialogs.push(d);
      }
      schedule();
    };
    const observer=new MutationObserver(changes=>{
      if (dialogs.some(d=>!d.isConnected) || changes.some(c=>c.type==='attributes' && c.target instanceof HTMLDialogElement)) refresh();
    });
    observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
    refresh();
    const pop=()=>{
      const closing=armed && !history.state?.[marker];
      armed=!!history.state?.[marker];
      if (closing && !unwinding) {
        const d=top();
        if (!d) current()?.back();
        else if (typeof d.requestClose==='function') d.requestClose();
        else if (d.dispatchEvent(new Event('cancel',{cancelable:true}))) d.close();
      }
      unwinding=false;
      schedule();
    };
    const key=(e:KeyboardEvent)=>{
      if (!e.metaKey && !e.ctrlKey && !e.altKey) delete document.documentElement.dataset.touch;
      if (e.key!=='Escape' || e.defaultPrevented || e.isComposing) return;
      // Let the native cancel event reach only the topmost dialog.
      if (top()) { e.stopPropagation(); return; }
      const layer=current();
      if (!layer || (e.target instanceof Element && e.target.closest('.vn,.modal') && layer.scope!=='overlay')) return;
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) layer.back();
    };
    const point=(e:PointerEvent)=>{
      if(e.pointerType==='touch' || e.pointerType==='pen') document.documentElement.dataset.touch='true';
      else delete document.documentElement.dataset.touch;
    };
    addEventListener('pointerdown',point,true);
    addEventListener('keydown',key,true);
    addEventListener('popstate',pop);
    return ()=>{
      live=false;
      sync=()=>{};
      observer.disconnect();
      removeEventListener('pointerdown',point,true);
      removeEventListener('keydown',key,true);
      removeEventListener('popstate',pop);
    };
  },[]);
}
