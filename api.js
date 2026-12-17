const cfg = window.JEOVA_RAFA_CONFIG || {};
export const configured = Boolean(cfg.supabaseUrl && cfg.supabasePublishableKey);
const url = (cfg.supabaseUrl || '').replace(/\/$/,'');
const key = cfg.supabasePublishableKey || '';
const SESSION_KEY='jeova-rafa-infantil:sessao:v1';
let session;
try { session=JSON.parse(localStorage.getItem(SESSION_KEY)||'null'); } catch { session=null; }
let authPromise;
export const userId = () => session?.user?.id || null;
export function friendlyError(error) {
  const m=String(error?.message||error);
  if(/campaign_closed/.test(m)) return 'O período de compartilhamentos terminou. As publicações continuam disponíveis para leitura e impressão.';
  if(/rate_limit/.test(m)) return 'Aguarde um pouco antes de publicar novamente.';
  if(/23505|duplicate/.test(m)) return 'Você já compartilhou uma reflexão neste dia. Retire a publicação anterior antes de compartilhar outra.';
  if(/captcha/i.test(m)) return 'Confirme a verificação e tente novamente.';
  if(/Failed to fetch|NetworkError|fetch failed/i.test(m)) return 'Não foi possível conectar. Confira a internet e tente novamente. Seu texto privado continua salvo.';
  return 'Não foi possível concluir. Seu texto privado continua salvo. Tente novamente ou avise a organização.';
}
async function request(path,{method='GET',body,token,prefer,signal}={}) {
  if(!configured) throw new Error('Mural ainda não conectado.');
  const headers={'apikey':key,'Content-Type':'application/json'};
  if(token) headers.Authorization=`Bearer ${token}`;
  if(prefer) headers.Prefer=prefer;
  const response=await fetch(url+path,{method,headers,body:body?JSON.stringify(body):undefined,signal:signal || AbortSignal.timeout(20000)});
  const raw=await response.text(); let data;
  try{data=raw?JSON.parse(raw):null;}catch{throw new Error('Resposta inválida do serviço.');}
  if(!response.ok) throw new Error(data?.message||data?.error_description||data?.msg||`HTTP ${response.status}`);
  return data;
}
function saveSession(data) {
  session={...data,expires_at:Math.floor(Date.now()/1000)+(data.expires_in||3600)};
  // If persistence fails, keep a usable in-memory session for this visit.
  try{localStorage.setItem(SESSION_KEY,JSON.stringify(session));}catch{}
  return session;
}
async function ensureSession(captchaToken) {
  if(session?.access_token && session.expires_at>Date.now()/1000+60) return session;
  if(session?.refresh_token){
    try{return saveSession(await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh_token}}));}
    catch(error){if(!/refresh_token|Refresh Token|Invalid Refresh|invalid_grant/i.test(error.message))throw error;session=null;}
  }
  return saveSession(await request('/auth/v1/signup',{method:'POST',body:{data:{},...(captchaToken?{gotrue_meta_security:{captcha_token:captchaToken}}:{})}}));
}
async function auth(captchaToken) {
  if(!authPromise) authPromise=ensureSession(captchaToken).finally(()=>{authPromise=null;});
  return authPromise;
}
export async function loadWall(day,signal) {
  const posts=await request(`/rest/v1/kids_reflections?day=eq.${Number(day)}&select=id,day,author_id,display_name,content,created_at&order=created_at.asc`,{signal});
  const comments=posts.length?await request(`/rest/v1/kids_comments?reflection_id=in.(${posts.map(p=>p.id).join(',')})&select=id,reflection_id,author_id,display_name,content,created_at&order=created_at.asc`,{signal}):[];
  return {posts,comments};
}
export async function publishReflection(day,name,content,captchaToken){
  const s=await auth(captchaToken);
  return request('/rest/v1/kids_reflections',{method:'POST',token:s.access_token,prefer:'return=representation',body:{day:Number(day),author_id:s.user.id,display_name:name.trim(),content}});
}
export async function publishComment(reflectionId,name,content,captchaToken){
  const s=await auth(captchaToken);
  return request('/rest/v1/kids_comments',{method:'POST',token:s.access_token,prefer:'return=representation',body:{reflection_id:reflectionId,author_id:s.user.id,display_name:name.trim(),content}});
}
export async function removePublication(table,id){
  if(!['reflections','comments'].includes(table))throw new Error('Tabela inválida.');
  const s=await auth();
  const result=await request(`/rest/v1/kids_${table}?id=eq.${encodeURIComponent(id)}`,{method:'DELETE',token:s.access_token,prefer:'return=representation'});
  if(!result?.length)throw new Error('Sem permissão para remover esta publicação.');
}
export async function isAdmin(){
  if(!session)return false;
  const s=await auth();
  return request('/rest/v1/rpc/is_campaign_admin',{method:'POST',token:s.access_token,body:{}});
}
