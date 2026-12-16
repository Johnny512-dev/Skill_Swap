import test from 'node:test';import assert from 'node:assert/strict';import {readCards,dueCards,gradeCard,DAY} from '../src/utils/flashcards.js';
const card={id:'a',front:'Question',back:'Answer',subject:'SQL',due:0,level:0};
test('spaced repetition increases interval and caps mastery',()=>{let c=card;for(let i=0;i<8;i++)c=gradeCard(c,'easy',0);assert.equal(c.level,5);assert.equal(c.due,30*DAY);});
test('again resets level and schedules short retry',()=>{assert.deepEqual(gradeCard({...card,level:5},'again',100),{...card,level:0,due:600100});});
test('due queue excludes future and orders oldest first',()=>{assert.deepEqual(dueCards([{...card,id:'b',due:10},card,{...card,id:'c',due:100}],10).map(c=>c.id),['a','b']);});
test('storage rejects duplicates and malformed cards',()=>{assert.deepEqual(readCards({getItem:()=>JSON.stringify([card,card,{...card,id:'b',level:99},null])},'x'),[card]);assert.deepEqual(readCards({getItem:()=>'{broken'},'x'),[]);});
test('invalid grade rejected',()=>assert.throws(()=>gradeCard(card,'unknown')));
