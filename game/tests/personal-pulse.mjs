// Only player copy. Conditions, titles and editorial notes stay in the manuscripts.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const read = name => fs.readFileSync(new URL('../../04-scenario/pulse-'+name+'.md',import.meta.url),'utf8').replaceAll('\r','');
const stories = {}, exchanges = {}, handles = {};
const copy = s => s.replaceAll('<br>','\n');
for(const section of read('personal-catalog').split('\n### ').slice(1)){
  const category = section.split('\n')[0].split(' · ')[1];
  for(const [,id,text] of section.matchAll(/^\*\*([STDJ]\d+)　.*?\*\*\n\n> (.*)$/gm)){
    assert(!stories[id]);
    stories[id]={member:({S:'T01',T:'T02',D:'T03',J:'T20'})[id[0]],category,text:copy(text)};
  }
}
for(const section of read('crossings').split('\n### ').slice(1)){
  const [title] = section.split('\n'), id = title.slice(0,3);
  for(const pair of title.slice(6).split(' × ')){
    const match = pair.trim().match(/^(.+?) `@(.+?)`/);
    if(match) handles[match[1]]=match[2];
  }
  exchanges[id]=section.split('\n').filter(x=>x.startsWith('> ')).map(line=>{
    const [,name,label,text]=line.match(/^> \*\*(.+?)\*\*(.*?)　(.+)$/);
    if(id.startsWith('F')) assert(handles[name],name);
    return {name,text:copy(text),...(label.trim()?{label:label.trim()}:{})};
  });
  assert(exchanges[id].length);
}
assert.deepEqual([stories,exchanges,handles].map(x=>Object.keys(x).length),[161,35,20]);
const path=new URL('../data/personal-pulse.json',import.meta.url);
const data=JSON.stringify({stories,exchanges,handles},null,2)+'\n';
if(process.argv.includes('--check'))assert(fs.readFileSync(path,'utf8')===data,'Regenerate personal-pulse.json');
else fs.writeFileSync(path,data);
