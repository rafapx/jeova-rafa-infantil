import test from 'node:test';
import assert from 'node:assert/strict';

function prepare(session=null){
  const values=new Map();if(session)values.set('jeova-rafa-infantil:sessao:v1',JSON.stringify(session));
  globalThis.window={JEOVA_RAFA_CONFIG:{supabaseUrl:'https://example.supabase.co',supabasePublishableKey:'sb_publishable_test'}};
  globalThis.localStorage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)};
  const calls=[];
  globalThis.fetch=async(url,options)=>{
    calls.push({url,...options,body:options.body?JSON.parse(options.body):null});
    return new Response(JSON.stringify(url.includes('/auth/')?{access_token:'test-access',refresh_token:'test-refresh',expires_in:3600,user:{id:'owner-uuid'}}:[{id:'post-uuid'}]),{status:200});
  };
  return calls;
}
test('publishing establishes an automatic anonymous session and sends only the chosen public fields',async()=>{
  const calls=prepare();
  const api=await import('../api.js?test=publish');
  assert.equal(calls.length,0,'Reading/importing the app must not create a session');
  await api.publishReflection(2,' Fábio ','Minha reflexão exata.','captcha-token');
  assert.ok(calls[0].url.endsWith('/auth/v1/signup'));
  assert.equal(calls[0].body.gotrue_meta_security.captcha_token,'captcha-token');
  assert.deepEqual(calls[1].body,{day:2,author_id:'owner-uuid',display_name:'Fábio',content:'Minha reflexão exata.'});
  assert.equal(calls[1].headers.Authorization,'Bearer test-access');
  assert.ok(calls[1].url.endsWith('/rest/v1/kids_reflections')); 
  await api.publishComment('post-uuid','Maria','Meu comentário.');
  assert.equal(calls.filter(c=>c.url.includes('/auth/')).length,1,'Reuse the same owner session');
  assert.ok(calls[2].url.endsWith('/rest/v1/kids_comments'));
  assert.deepEqual(calls[2].body,{reflection_id:'post-uuid',author_id:'owner-uuid',display_name:'Maria',content:'Meu comentário.'});
});
test('an expired session refreshes instead of losing ownership by creating a new visitor',async()=>{
  const calls=prepare({access_token:'expired',refresh_token:'saved-refresh',expires_at:0,user:{id:'owner-uuid'}});
  const api=await import('../api.js?test=refresh');
  await api.publishComment('post-uuid','Fábio','Uma palavra.');
  assert.ok(calls[0].url.endsWith('/auth/v1/token?grant_type=refresh_token'));
  assert.deepEqual(calls[0].body,{refresh_token:'saved-refresh'});
  assert.ok(!calls.some(c=>c.url.includes('/signup')));
});
test('wall reads do not transmit private notes or create a visitor session',async()=>{
  const calls=prepare();
  globalThis.fetch=async(url,options)=>{calls.push({url,...options});return new Response('[]',{status:200});};
  const api=await import('../api.js?test=read');
  assert.deepEqual(await api.loadWall(2),{posts:[],comments:[]});
  assert.equal(calls.length,1);
  assert.equal(calls[0].method,'GET');
  assert.ok(!calls[0].body);
  assert.ok(calls[0].url.includes('day=eq.2'));
});
