export const STORAGE_KEY = 'jeova-rafa-infantil:diario:v1';
export const CLOSING_TIME = '2027-01-01T03:00:00Z';
export const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function localDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  const get = type => parts.find(p=>p.type===type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
export function currentDay(now = new Date()) {
  const date = localDate(now);
  if (date < '2026-12-17') return 1;
  if (date > '2026-12-31') return 15;
  return Number(date.slice(-2)) - 16;
}
export function statusOf(entry = {}) {
  return entry.read && entry.prayed ? 'complete' : entry.read ? 'read' : entry.prayed ? 'prayed' : 'pending';
}
export const statusLabels = {complete:'Li e orei',read:'Li as referências',prayed:'Orei',pending:'Ainda não marcado'};
export const emptyEntry = () => ({read:false, prayed:false, requests:'', reflection:''});
export function readReferenceIndexes(entry, total) {
  // Older diaries had only a single day-level reading checkbox.
  if(!Array.isArray(entry.readReferences)) return entry.read ? Array.from({length:total},(_,i)=>i) : [];
  return [...new Set(entry.readReferences.filter(i=>Number.isInteger(i)&&i>=0&&i<total))].sort((a,b)=>a-b);
}
export function toggleReference(entry, index, total) {
  if(!Number.isInteger(index)||index<0||index>=total)throw new Error('Referência inválida.');
  const indexes=new Set(readReferenceIndexes(entry,total));
  if(indexes.has(index))indexes.delete(index);else indexes.add(index);
  const readReferences=[...indexes].sort((a,b)=>a-b);
  return {...entry,readReferences,read:readReferences.length===total};
}
export function setAllReferences(entry, total, read) {
  return {...entry,read:Boolean(read),readReferences:read?Array.from({length:total},(_,i)=>i):[]};
}
export function paragraphHTML(text) {
  // Only add visual paragraph breaks; do not paraphrase or remove any words.
  const sentences = String(text).match(/[^.!?]+[.!?]+(?:[”"])?|[^.!?]+$/g) || [String(text)];
  const groups=[]; let buffer='';
  for(const sentence of sentences) {
    buffer += sentence;
    if(buffer.length > 280){ groups.push(buffer.trim()); buffer=''; }
  }
  if(buffer.trim()) groups.push(buffer.trim());
  return groups.map(p=>`<p>${escapeHTML(p)}</p>`).join('');
}
export function validateBackup(value) {
  if(!value || value.format !== 'jeova-rafa-infantil-v1' || !value.entries || typeof value.entries !== 'object') throw new Error('Este arquivo não é uma cópia do diário Jeová Rafá Infantil.');
  const result={};
  for(let n=1;n<=15;n++){
    const e=value.entries[n]; if(!e) continue;
    if(typeof e !== 'object' || typeof e.requests !== 'string' || typeof e.reflection !== 'string' || e.requests.length>30000 || e.reflection.length>30000) throw new Error('A cópia contém um registro inválido.');
    result[n]={read:e.read===true,prayed:e.prayed===true,requests:e.requests,reflection:e.reflection};
    if(e.readReferences !== undefined){
      if(!Array.isArray(e.readReferences)||e.readReferences.length>100||e.readReferences.some(i=>!Number.isInteger(i)||i<0||i>=100))throw new Error('A cópia contém marcações de leitura inválidas.');
      result[n].readReferences=[...new Set(e.readReferences)].sort((a,b)=>a-b);
    }
  }
  return result;
}
export function publicPrintHTML(day, posts, comments=[], includeComments=false) {
  // Names and user IDs are intentionally never interpolated into public exports.
  return `<header><p>Jeová Rafá Infantil · Reflexões compartilhadas</p><h1>${escapeHTML(day.date.slice(8))}/12 · Dia ${day.day}</h1><h2>${escapeHTML(day.title)}</h2></header>`+
    posts.map((post,index)=>`<article><h2>Reflexão ${index+1}</h2><div class="printed-text">${escapeHTML(post.content)}</div>`+
      (includeComments ? comments.filter(c=>c.reflection_id===post.id).map((c,i)=>`<section><h3>Comentário ${i+1}</h3><div class="printed-text">${escapeHTML(c.content)}</div></section>`).join('') : '')+'</article>').join('');
}
