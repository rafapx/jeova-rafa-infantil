// All generation stays in this browser. No diary data is uploaded.
export function createDiaryPDF(PDF,records,profile={},avatarData=null){
 const doc=new PDF({unit:'mm',format:'a4',orientation:'portrait',compress:true});
 const palette={green:[35,96,68],gold:[190,148,57],ink:[39,57,47],blue:[234,245,250],cream:[255,249,229],lilac:[247,239,251]};
 let y=0,page=0;
 const write=(text,size=11,bold=false,color=palette.ink)=>{doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor(...color);doc.text(String(text),25,y);};
 function newPage(record,continued=false){
  if(page++)doc.addPage();
  doc.setFillColor(250,253,246);doc.rect(0,0,210,297,'F');
  doc.setDrawColor(...palette.gold);doc.setLineWidth(.65);doc.roundedRect(13,13,184,271,5,5,'S');
  doc.setFillColor(...palette.green);doc.roundedRect(18,18,174,47,4,4,'F');
  doc.setFillColor(255,226,139);doc.circle(183,24,1.3,'F');doc.circle(177,59,.8,'F');
  y=27;write('JEOVÁ RAFÁ INFANTIL',10,true,[255,233,171]);
  y=37;write(record.includeNotes?'Meu diário de oração':'Meu dia de oração',17,true,[255,255,255]);
  if(profile.name){y=45;doc.setFontSize(12);const n=doc.splitTextToSize(profile.name,126);write(n[0],12,true,[255,233,171]);if(n.length>1){y=50;write(n.slice(1).join(' '),9,false,[255,233,171]);}}
  y=59;write(record.date+(continued?' · continuação':''),9,false,[255,255,255]);
  if(avatarData&&['boy','girl'].includes(profile.avatar)){
   doc.saveGraphicsState();doc.rect(158,24,27,36,null);doc.clip();doc.discardPath();
   doc.addImage(avatarData,'PNG',profile.avatar==='girl'?131:158,24,54,36,'avatar','FAST');doc.restoreGraphicsState();
  }
  doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(83,110,84);
  doc.text('Uma lembrança do meu caminho de oração',105,277,{align:'center'});
  doc.text(String(page),187,277,{align:'right'});y=75;
 }
 function textBlock(text,record,{size=11,bold=false,color=palette.ink}={}){
  doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);
  const lines=doc.splitTextToSize(String(text),158),lineHeight=size*.48;
  for(const line of lines){if(y+lineHeight>267)newPage(record,true);write(line,size,bold,color);y+=lineHeight;}
  y+=3;
 }
 function section(title,text,record,color){
  if(y>246)newPage(record,true);
  doc.setFillColor(...color);doc.roundedRect(23,y-4,164,10,2,2,'F');
  write(title,11,true,palette.green);y+=12;
  if(text&&text.trim())textBlock(text,record);
  else{doc.setDrawColor(182,197,174);doc.setLineWidth(.2);for(let i=0;i<3;i++){if(y+8>267)newPage(record,true);doc.line(25,y+5,185,y+5);y+=8;}y+=4;}
 }
 records.forEach(record=>{
  newPage(record);textBlock(record.title,record,{size:15,bold:true,color:palette.green});
  section('Vamos orar!',record.prayer,record,[235,245,224]);
  section('Na Bíblia',record.references,record,palette.blue);
  if(record.includeNotes){textBlock(record.participation,record,{size:9,color:[86,104,80]});section('Meus outros pedidos de oração',record.requests,record,palette.cream);section('Deus falou comigo',record.reflection,record,palette.lilac);}
 });
 doc.setProperties({title:'Meu diário de oração · Jeová Rafá Infantil',subject:'Diário pessoal de oração',creator:'Jeová Rafá Infantil'});
 return doc;
}
let library;
export async function loadPDFLibrary(){
 if(globalThis.jspdf?.jsPDF)return globalThis.jspdf.jsPDF;
 if(!library)library=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='./vendor/jspdf.umd.min.js';script.onload=()=>resolve(globalThis.jspdf.jsPDF);script.onerror=()=>{library=null;reject(new Error('Não foi possível carregar o PDF. Abra o aplicativo com internet e tente novamente.'));};document.head.append(script);});
 return library;
}
export function recordsFromPrintHTML(html){
 const box=document.createElement('div');box.innerHTML=html;
 return Array.from(box.querySelectorAll('.diary-sheet')).map(sheet=>({
  includeNotes:!!sheet.querySelector('.diary-participation'),date:sheet.querySelector('.diary-date').textContent,
  title:sheet.querySelector('.diary-theme').textContent,
  prayer:Array.from(sheet.querySelectorAll('.diary-prayer p')).map(p=>p.textContent).join('\n\n'),
  references:Array.from(sheet.querySelector('.diary-bible p').childNodes).map(n=>n.nodeName==='BR'?'\n':n.textContent).join(''),
  participation:sheet.querySelector('.diary-participation')?.textContent||'',
  requests:sheet.querySelector('[data-note-title="Meus outros pedidos de oração"] .printed-text')?.textContent||'',
  reflection:sheet.querySelector('[data-note-title="Deus falou comigo"] .printed-text')?.textContent||''
 }));
}
