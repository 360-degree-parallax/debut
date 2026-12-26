import {expect,it} from 'vitest';
import {visuals} from '../src/core/album-board';
import {trackTitle, trackLabel} from '../src/core/track-names';
import {liveSong} from '../src/core/newsong-live';
import {teamGame} from './helpers-a1216';
import {ensureActivity} from '../src/core/activity';
import {R} from '../src/game';
import songs from '../data/songs.json';
import memberWork from '../data/member-work.json';
it('모든 비주얼에 타이틀 한 곡과 수록곡 두 곡이 있고 앨범명과 구분된다',()=>{
 const names=visuals.flatMap(v=>['t1','b1','b2'].map(id=>trackTitle(v,id)));
 expect(names).not.toContain(undefined);
 const all=[...names,...visuals.map(v=>v.name),...songs.songs.map(x=>x.title),...Object.values(memberWork.members).flatMap(x=>x.titles)];
 expect(new Set(all).size).toBe(all.length);
 expect(trackLabel(undefined,'b2',2)).toBe('수록곡 2');
 expect(trackTitle({visual:'없는 비주얼'},'t1')).toBeUndefined();
});
it('직접 지은 앨범 이름과 라이브 타이틀을 구분한다',()=>{
 const s=teamGame(8,60);
 ensureActivity(s,R);
 s.activity!.comeback=60;
 s.albumShelf=[{cycle:1,day:60,name:'내가 지은 이름',visual:'하이틴',theme:'우정',sound:'팝록',title:null}];
 expect(liveSong(s)).toBe('방학 말고 너');
 expect(s.albumShelf[0]?.name).toBe('내가 지은 이름');
});
