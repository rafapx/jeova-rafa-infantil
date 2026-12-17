import test from 'node:test';
import assert from 'node:assert/strict';
import {diaryDayHTML} from '../diary-print.js';
import {paragraphHTML} from '../core.js';
import {campaign} from '../campaign.js';
test('decorated diary preserves prayer and notes and escapes private text',()=>{
 const day=campaign.days[0],note='<Meu pedido>\nSegunda linha & oração';
 const html=diaryDayHTML(day,{requests:note,reflection:'Minha reflexão.',prayed:true},{name:'Ana <3',avatar:'girl'},true);
 assert.ok(html.includes('Ana &lt;3'));
 assert.ok(html.includes('&lt;Meu pedido&gt;\nSegunda linha &amp; oração'));
 assert.ok(html.includes('diary-girl'));
 assert.ok(html.includes('personagens-v2.png'));
 assert.ok(html.includes('Minha reflexão.'));
 assert.ok(html.includes(paragraphHTML(day.body)));
});
test('print without notes omits private details and invalid avatars; blank diary offers writing space',()=>{
 const day=campaign.days[0];
 const html=diaryDayHTML(day,{requests:'SEGREDO',reflection:'PRIVADO'},{name:'',avatar:'invalid'},false);
 assert.ok(!html.includes('SEGREDO'));assert.ok(!html.includes('PRIVADO'));assert.ok(!html.includes('<img'));
 const empty=diaryDayHTML(day,{}, {name:'João',avatar:'boy'},true);
 assert.equal((empty.match(/diary-writing-lines/g)||[]).length,2);
 assert.ok(empty.includes('Personagem menino'));
});
