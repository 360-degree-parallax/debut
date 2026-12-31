// 정해진 칸(DATA.fields): 원본 한 자리의 값을 알맞은 입력으로 그리고, 범위를 넘으면 넣지 않는다. 고친 값은 원본 고침(source.mjs)으로 모인다.
import { checkRelations, validate } from '../../../studio/model.mjs';
import { h, icon, toast } from './dom.mjs';
import { DATA } from './data.mjs';
import { mine } from './state.mjs';
import { numIn, seg, sel, typed } from './form.mjs';
import { now, orig, setValue } from './source.mjs';
import { paint } from './frame.mjs';

export const FIELDS = DATA.fields;
const keyOf = (file, at) => file + JSON.stringify(at), byAt = new Map(FIELDS.map((f) => [keyOf(f.file, f.at), f]));
export const fieldAt = (file, at) => byAt.get(keyOf(file, at));
export const valueOf = (f) => now(f.file, f.at);
export const wasOf = (f) => orig(f.file, f.at);
export const changed = (f) => valueOf(f) !== wasOf(f);
/** 원본 한 자리를 고치고, 남은 같은 글이 있으면 알린다 */
export function change(file, at, v, all) {
  const r = setValue(file, at, v, { all });
  if (r.bad) { toast(r.bad); paint(); return false; }
  if ((r.left || r.tag) && !all && orig(file, at) !== '') toast(r.tag ? '이 말은 게임이 다른 자료를 찾는 이름표로도 써요. 따로 바꾸면 짝을 못 찾을 수 있어요.' : `똑같은 글이 원본에 ${r.left}곳 더 있어요.`, '모두 함께 고치기', () => change(file, at, v, true));
  return true;
}
const wrong = (f, v) => { if (f.type === 'pick') return f.options.some(([k]) => k === v) ? '' : '목록에 있는 것만 고를 수 있어요.'; try { validate({ ...f, value: wasOf(f) }, v); } catch { return f.type === 'number' ? `${f.short}: ${f.min}부터 ${f.max}까지${f.integer === false ? '' : '의 정수로'} 적어 주세요.` : f.type === 'address' ? '호칭은 한글이나 영문으로 16자까지 적어 주세요.' : '빈 글이나 160자가 넘는 글은 넣을 수 없고, { } 칸은 그대로 두어야 해요.'; } return ''; };
export function setField(f, v) {
  const bad = f.locked ? '이벤트 화면에서 고친 수치예요. 그 이벤트에서 고쳐 주세요.' : wrong(f, v);
  if (bad) { toast(bad); paint(); return false; }
  return change(f.file, f.at, v);
}
const optText = (f, v) => (f.options ?? []).find((o) => Array.isArray(o) && o[0] === v)?.[1] ?? (f.type === 'address' && !v ? '자동' : f.type === 'asset' ? '원래 그림' : typeof v === 'number' ? v.toLocaleString('ko') : v);
const unit = (f, v) => (f.unit && f.unit !== '0~1' ? `${optText(f, v)}${f.unit === '원' ? '원' : ' ' + f.unit}` : optText(f, v));
const back = (f) => changed(f) && h('button.fdback', { 'aria-label': `${f.label} 원래대로`, onclick: () => setValue(f.file, f.at, wasOf(f)) }, `원래 ${unit(f, wasOf(f))} · 되돌리기`);
/** 돈: 보고 있을 때는 쉼표를 넣고, 고칠 때는 숫자 칸으로 바꾼다 */
function commaIn(label, v, set, p) {
  const i = numIn(label, v, set, p), show = () => { const n = i.value; i.type = 'text'; i.value = Number(n).toLocaleString('ko'); };
  i.inputMode = 'numeric'; show();
  i.addEventListener('focus', () => { if (i.type === 'number') return; const n = i.value.replaceAll(',', ''); i.type = 'number'; i.value = n; i.select(); });
  i.addEventListener('blur', () => { if (i.type === 'number') show(); });
  return i;
}
const LONG = 200;
/** 이벤트 전체처럼 긴 목록: 지금 값만 그려 두고, 그 칸을 누르거나 글쇠로 들어왔을 때 채운다 */
function longPick(f, v, set) {
  const s = sel(f.label, v, f.options.filter(([k]) => k === v), set);
  const fill = () => { if (s.length > 1) return; const at = f.options.findIndex(([k]) => k === v), opt = ([k, t]) => h('option', { value: k }, t); s.prepend(...f.options.slice(0, Math.max(at, 0)).map(opt)); s.append(...f.options.slice(at + 1).map(opt)); };
  s.addEventListener('pointerdown', fill); s.addEventListener('focus', fill);
  return s;
}
/** 입력만 */
export function control(f) {
  const v = valueOf(f), set = (x) => setField(f, x);
  if (f.locked) return h('b.fdlock', { title: '이벤트 화면에서 고친 수치예요.' }, optText(f, v));
  if (f.type === 'number') return h('span.fdnum', {}, (f.unit === '원' ? commaIn : numIn)(f.label, v, set, { min: f.min, max: f.max, step: f.integer === false || !Number.isInteger(v) ? 'any' : 1 }), f.unit && h('span', {}, f.unit));
  if (f.type === 'pick') return f.options.length > LONG ? longPick(f, v, set) : sel(f.label, v, f.options, set);
  if (f.type === 'tone') return seg(v, f.options.map((o) => [o, o === '해요' ? '해요체' : o]), set, { 'aria-label': f.label });
  if (f.type === 'color') return h('input.fdcolor', { type: 'color', value: v, 'aria-label': f.label, onchange: (ev) => set(ev.target.value.toUpperCase()) });
  if (f.type === 'asset') return h('details.fdpics', { 'data-value': v }, h('summary', {}, h('img', { src: v, alt: '' }), '그림 바꾸기'), h('div', {}, f.options.map((p) => h('button' + (p === v ? '.on' : ''), { 'aria-label': `${f.label} ${p.split('/').pop()}`, 'aria-pressed': String(p === v), onclick: () => set(p) }, h('img', { src: p, alt: '', loading: 'lazy' })))));
  if (f.type === 'address') return h('input', { type: 'text', value: v, placeholder: '자동', maxLength: 16, 'aria-label': f.label, onchange: (ev) => set(ev.target.value.trim()) });
  return typed('p.fdtext', v, f.label, set, { must: true });
}
/** 이름 · 입력 · 원래 값 한 묶음 */
export const cell = (f, name = f.short) => h('div.fd' + (changed(f) ? '.now' : '') + (f.type === 'text' ? '.fdw' : ''), { 'data-field': f.id }, h('span', {}, name, f.unit === '원' && h('small', {}, `${(valueOf(f) / 10000).toLocaleString('ko')}만 원`)), control(f), back(f));
/** 공통 글의 상태. 「초안」이면 게임에 나오지 않는다 */
export const ready = (file, at, label) => h('span.ready', {}, seg(now(file, at) === '초안' ? '초안' : '확정', [['초안', '초안'], ['확정', '확정']], (v) => change(file, at, v), { 'aria-label': `${label} 상태` }));
/** 자료의 글 한 줄(정해진 칸이 아닌 것) */
export function textCell(file, at, label, { blank, name = label } = {}) {
  const v = now(file, at), was = orig(file, at);
  return h('div.fd.fdw' + (v !== was ? '.now' : ''), {}, typed('p.fdtext', v, label, (x) => change(file, at, x), { must: !blank, name }), v !== was && h('button.fdback', { onclick: () => setValue(file, at, was) }, `${was ? `원래 “${was}”` : '원래 빈칸'} · 되돌리기`));
}
/** 고친 칸이 범위와 서로의 조건에 맞는가 */
export function fieldTroubles() {
  if (!Object.keys(mine.src).length) return [];
  const all = FIELDS.map((f) => ({ ...f, value: wasOf(f) })), hot = all.filter(changed), out = [];
  if (!hot.length) return out;
  for (const f of hot) { const bad = f.locked ? `${f.label}: 이벤트 화면에서 고친 수치예요.` : wrong(f, valueOf(f)); if (bad) out.push({ where: '', text: `데이터베이스 「${f.tab}」 ${f.label}: ${bad}` }); }
  try { checkRelations(all, new Map(hot.map((f) => [f.id, { after: valueOf(f) }]))); } catch (e) { out.push({ where: '', text: `데이터베이스: ${e.message}` }); }
  return out;
}
export const hotCount = (list) => { const n = list.filter(changed).length; return n > 0 && h('em', { 'aria-label': `고친 것 ${n}개` }, String(n)); };
/** 찾아온 칸을 보이는 자리로 */
export function reveal(root, id) { const e = [...root.querySelectorAll('[data-field]')].find((x) => x.dataset.field === id); if (!e) return; for (let d = e.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; e.classList.add('at'); e.scrollIntoView({ block: 'center' }); }
export const listen = (file) => h('button.fdplay', { 'aria-label': `${file} 듣기`, onclick: (ev) => play(file, ev.currentTarget) }, icon('play'));
let sound, from;
function play(file, button) {
  const same = from === button; sound?.pause(); from?.classList.remove('on'); from = null; if (same) return;
  sound = new Audio(`audio/${file}.ogg`); sound.volume = Math.min(1, Math.max(0, now('data/bgm.json', ['volume']))); from = button; button.classList.add('on');
  sound.onended = () => { button.classList.remove('on'); from = null; };
  sound.play().catch(() => { button.classList.remove('on'); from = null; toast('소리를 불러오지 못했어요.'); });
}
export const hush = () => { sound?.pause(); from?.classList.remove('on'); from = null; };
