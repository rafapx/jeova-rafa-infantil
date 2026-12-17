import test from 'node:test';
import assert from 'node:assert/strict';
import {currentDay,localDate,statusOf,paragraphHTML,validateBackup,publicPrintHTML,escapeHTML,emptyEntry,readReferenceIndexes,toggleReference,setAllReferences} from '../core.js';
import {campaign} from '../campaign.js';

test('campaign day follows Brasília, including midnight and out-of-period access',()=>{
  assert.equal(localDate(new Date('2026-12-18T02:59:59Z')),'2026-12-17');
  assert.equal(currentDay(new Date('2026-12-18T02:59:59Z')),1);
  assert.equal(currentDay(new Date('2026-12-18T03:00:00Z')),2);
  assert.equal(currentDay(new Date('2026-12-16T12:00:00Z')),1);
  assert.equal(currentDay(new Date('2027-01-01T03:00:00Z')),15);
});
test('reading and prayer are independent',()=>{
  assert.equal(statusOf({read:false,prayed:true}),'prayed');
  assert.equal(statusOf({read:true,prayed:false}),'read');
  assert.equal(statusOf({read:true,prayed:true}),'complete');
  assert.equal(statusOf({}),'pending');
});
test('public export strips all author identities including comment identities, preserves exact contents and escapes markup',()=>{
  const posts=[{id:'one',author_id:'secret-user',display_name:'Fábio',content:'Minha reflexão <script>alert(1)</script>'},{id:'two',display_name:'Maria',content:'Outra reflexão.'}];
  const comments=[{reflection_id:'one',author_id:'secret-commenter',display_name:'José',content:'Meu comentário & oração.'}];
  const html=publicPrintHTML(campaign.days[1],posts,comments,true);
  for(const value of ['Fábio','Maria','José','secret-user','secret-commenter','<script>'])assert.ok(!html.includes(value));
  assert.ok(html.includes('Reflexão 1'));assert.ok(html.includes('Reflexão 2'));assert.ok(html.includes('Comentário 1'));
  assert.ok(html.includes('Minha reflexão &lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(!publicPrintHTML(campaign.days[1],posts,comments,false).includes('Meu comentário'));
});
test('layout preserves the complete original prayer text, changing only visual whitespace',()=>{
  for(const d of campaign.days){
    const html=paragraphHTML(d.body);
    const text=html.replace(/<\/?p>/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
    assert.equal(text.replace(/\s+/g,' ').trim(),d.body);
  }
  assert.equal(campaign.days.length,15);
  assert.deepEqual(campaign.days.map(d=>d.day),Array.from({length:15},(_,i)=>i+1));
  assert.equal(campaign.closing.guidance,'Marque o quadradinho depois de orar. Se precisar, leia com um adulto.');
  assert.ok(campaign.days.every(d=>d.referencesList.length>=3));
});
test('backup validation accepts personal notes and rejects malformed or foreign files',()=>{
  assert.deepEqual(validateBackup({format:'jeova-rafa-infantil-v1',entries:{1:{read:true,prayed:false,requests:'Pedido',reflection:'Reflexão'}}})[1],{read:true,prayed:false,requests:'Pedido',reflection:'Reflexão'});
  assert.throws(()=>validateBackup({format:'wrong',entries:{}}));
  assert.throws(()=>validateBackup({format:'jeova-rafa-infantil-v1',entries:{1:{reflection:[],requests:'x'}}}));
  assert.ok(!Object.hasOwn(validateBackup({format:'jeova-rafa-infantil-v1',entries:JSON.parse('{"__proto__":{"polluted":true}}')}),'__proto__'));
});
test('untrusted reflection names and contents cannot inject HTML',()=>{
  assert.equal(escapeHTML('<img src=x onerror="alert(1)">'), '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
});
test('each reference toggles independently and the day is read only when all are marked',()=>{
  const original={...emptyEntry(),prayed:true,reflection:'Meu registro',requests:'Meu pedido'};
  let entry=toggleReference(original,1,3);
  assert.deepEqual(entry.readReferences,[1]);assert.equal(entry.read,false);assert.equal(entry.prayed,true);
  entry=toggleReference(entry,0,3);entry=toggleReference(entry,2,3);
  assert.equal(entry.read,true);assert.equal(statusOf(entry),'complete');
  entry=toggleReference(entry,1,3);
  assert.deepEqual(entry.readReferences,[0,2]);assert.equal(entry.read,false);assert.equal(statusOf(entry),'prayed');
  assert.equal(entry.reflection,original.reflection);assert.equal(entry.requests,original.requests);
  assert.equal(original.read,false);assert.equal(original.readReferences,undefined);
  assert.throws(()=>toggleReference(entry,3,3));
});
test('old full-day reading marks migrate to all references without changing personal entries',()=>{
  assert.deepEqual(readReferenceIndexes({...emptyEntry(),read:true},3),[0,1,2]);
  assert.deepEqual(readReferenceIndexes(emptyEntry(),3),[]);
  const entry=toggleReference({...emptyEntry(),read:true},1,3);
  assert.deepEqual(entry.readReferences,[0,2]);assert.equal(entry.read,false);
  assert.deepEqual(setAllReferences(entry,3,true).readReferences,[0,1,2]);
  assert.deepEqual(setAllReferences(entry,3,false).readReferences,[]);
});
test('individual reading progress survives a diary backup and restore, rejecting invalid indexes',()=>{
  const entry=toggleReference(emptyEntry(),2,5);
  const backup=JSON.parse(JSON.stringify({format:'jeova-rafa-infantil-v1',entries:{2:entry}}));
  assert.deepEqual(validateBackup(backup)[2],entry);
  backup.entries[2].readReferences=[-1];assert.throws(()=>validateBackup(backup));
  backup.entries[2].readReferences=['2'];assert.throws(()=>validateBackup(backup));
});
